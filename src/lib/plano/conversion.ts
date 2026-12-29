// De sí a proyecto: cuando se aprueba el anticipo de una propuesta, se crean
// el cliente (si no existía), el proyecto, sus hitos, las cuentas de cobro en
// borrador de los pagos que faltan y la invitación al portal.
//
// Idempotente: los webhooks se repiten por diseño. La propuesta se "reclama"
// con un UPDATE condicional (aceptada → convertida); solo el primero que lo
// logra convierte. El reclamo va en la misma transacción que todo lo demás: si
// algo falla, la base queda como si no se hubiera intentado y el siguiente
// intento parte de cero. Antes iba por pasos, y el proyecto a medias que dejaba
// una falla hacía chocar por `slug` a cada reintento.
//
// Nadie reintenta solo: la pasarela ya registró el pago y no vuelve a llamar.
// Por eso una falla le avisa a Mike, que la completa con un botón desde la
// propuesta. Ese botón sirve también para el anticipo que llegó por fuera de la
// pasarela (transferencia, o cualquier pago en dólares).
//
// Nunca lanza: el pago ya entró. Un fallo aquí no debe hacer que la pasarela
// reintente en bucle.

import { and, eq, isNull } from 'drizzle-orm'
import { db } from '../../db'
import { clients, payments, propuestas } from '../../db/schema'
import { crearAltaEn, type Alta } from '../alta-cliente'
import { slugify } from '../capacitacion/tipos'
import { loadEmisorYConfig, type Tx } from '../cuentas-cobro-db'
import { causaSinDatos } from '../db-errores'
import { SITE_URL } from '../email'
import { parseFechaCalendario } from '../fecha-co'
import { sendPush } from '../notify'
import { normalizePhone } from '../phone'
import { inviteUser, isValidEmail } from '../portal/invitations'
import { snapshotDe, version, type Propuesta } from './db'
import type { Snapshot } from './tipos'

export type ResultadoConversion = { convertida: boolean; projectId?: number; motivo?: string }

const YA_CONVERTIDA = 'ya convertida'

/** A qué correo le llega la invitación al portal, si hay uno que sirva. */
export function correoDeInvitacion(s: Snapshot): string | null {
  const correo = s.cliente.correo || s.contacto.contacto.correo
  return correo && isValidEmail(correo) ? correo : null
}

async function clienteDe(tx: Tx, p: Propuesta, s: Snapshot): Promise<Alta['cliente']> {
  if (p.clientId) return p.clientId
  const correo = s.cliente.correo || s.contacto.contacto.correo
  if (correo) {
    const [existente] = await tx.select({ id: clients.id }).from(clients).where(eq(clients.email, correo)).limit(1)
    if (existente) return existente.id
  }
  return {
    name: s.cliente.nombre || s.contacto.contacto.nombre || p.titulo,
    email: correo || null,
    phone: normalizePhone(s.cliente.telefono || s.contacto.contacto.telefono),
    company: s.cliente.empresa || null,
    billingInfo: s.cliente.documento ? JSON.stringify({ documento: s.cliente.documento }) : null,
    notes: `Creado desde la propuesta #${p.id} de Plano.`,
  }
}

/**
 * `manual` es Mike diciendo desde el panel que el anticipo ya le llegó: queda
 * escrito en la nota del proyecto, y una falla la ve en la pantalla en vez de
 * recibirla como aviso.
 */
export async function convertir(p: Propuesta, { manual = false } = {}): Promise<ResultadoConversion> {
  if (!p.aceptadaVersion) return { convertida: false, motivo: 'sin versión aceptada' }
  try {
    // Lo que se puede leer antes se lee antes: con la transacción abierta nadie
    // más escribe en la base.
    const v = await version(p.id, p.aceptadaVersion)
    if (!v) throw new Error('versión aceptada no encontrada')
    const s = snapshotDe(v)
    const { emisor, config } = await loadEmisorYConfig()
    const correo = correoDeInvitacion(s)
    const firma = s.hitos.find((h) => h.id === 'firma')?.fecha
    const publicacion = s.hitos.find((h) => h.id === 'publicacion')?.fecha
    const ahora = new Date()

    const creada = await db.transaction(async (tx) => {
      const reclamada = await tx
        .update(propuestas)
        .set({ estado: 'convertida', actualizadaEl: ahora })
        .where(and(eq(propuestas.id, p.id), eq(propuestas.estado, 'aceptada'), isNull(propuestas.projectId)))
      if (reclamada.rowsAffected === 0) return null

      const alta = await crearAltaEn(
        tx,
        {
          cliente: await clienteDe(tx, p, s),
          proyecto: {
            slug: `${slugify(s.titulo).slice(0, 50) || 'proyecto'}-p${p.id}`,
            titulo: s.titulo,
            descripcion: s.resumen || null,
            inicio: firma ? parseFechaCalendario(firma) : ahora,
            fin: publicacion ? parseFechaCalendario(publicacion) : null,
            notaInterna: `Propuesta #${p.id}, versión ${v.version} aceptada por ${p.aceptadaPor} (constancia ${p.aceptacionHuella}).${manual ? ' Anticipo confirmado a mano desde el panel.' : ''}`,
          },
          hitos: s.hitos.filter((h) => h.id !== 'firma').map((h) => ({ titulo: h.nombre, descripcion: h.entregable, fecha: parseFechaCalendario(h.fecha) })),
          // El anticipo ya entró; las cuentas de cobro son de lo que falta.
          // Solo en pesos: la cuenta de cobro es un documento colombiano.
          cuentas: (s.moneda === 'COP' ? s.plan.pagos.slice(1) : []).map((pago) => ({
            concepto: pago.concepto,
            detalle: `${pago.concepto} del proyecto "${s.titulo}", según la propuesta aceptada (versión ${v.version}).`,
            monto: pago.monto,
            vence: parseFechaCalendario(pago.vence),
            contrato: `Propuesta ${p.id}-v${v.version}`,
            notas: pago.radicarAntesDe ? `Radicar a más tardar el ${pago.radicarAntesDe}.` : null,
          })),
          ciudad: emisor.ciudad || null,
        },
        config,
        ahora,
      )
      await tx.update(propuestas).set({ clientId: alta.clienteId, projectId: alta.proyectoId }).where(eq(propuestas.id, p.id))
      if (p.anticipoPaymentId) await tx.update(payments).set({ clientId: alta.clienteId }).where(eq(payments.id, p.anticipoPaymentId))
      if (correo) await tx.update(clients).set({ portalEnabled: true }).where(eq(clients.id, alta.clienteId))
      return alta
    })
    if (!creada) return { convertida: false, motivo: YA_CONVERTIDA }

    // La invitación sale por correo (Resend); sin RESEND_API_KEY queda creada y
    // Mike comparte el enlace desde el panel del portal.
    if (correo) {
      await inviteUser({ clientId: creada.clienteId, email: correo, name: s.cliente.nombre || null, role: 'owner', invitedBy: 'plano' }).catch(() => null)
    }

    // Si lo creó él con el botón, ya está mirando el resultado.
    if (!manual) {
      await sendPush('Anticipo pagado: proyecto creado', `${s.titulo} · ${s.cliente.nombre || ''}`.trim(), {
        priority: 4,
        tags: 'moneybag',
        click: `${SITE_URL}/admin/projects/${creada.proyectoId}`,
      }).catch(() => {})
    }

    return { convertida: true, projectId: creada.proyectoId }
  } catch (e) {
    const motivo = causaSinDatos(e)
    console.error(`[plano] la propuesta ${p.id} no se convirtió en proyecto:`, motivo)
    if (!manual) {
      await sendPush('Anticipo pagado, pero el proyecto no se creó', `${p.titulo}. No quedó nada a medias: ábrela y créalo con un clic.`, {
        priority: 5,
        tags: 'warning',
        click: `${SITE_URL}/admin/plano/${p.id}`,
      }).catch(() => {})
    }
    return { convertida: false, motivo }
  }
}

/** Desde la pasarela: si el pago aprobado es el anticipo de una propuesta, la convierte. Nunca lanza. */
export async function convertirPorReferencia(reference: string): Promise<ResultadoConversion> {
  try {
    const [pago] = await db.select({ id: payments.id, status: payments.status, source: payments.source }).from(payments).where(eq(payments.reference, reference)).limit(1)
    if (!pago || pago.source !== 'propuesta' || pago.status !== 'approved') return { convertida: false }
    const [p] = await db.select().from(propuestas).where(eq(propuestas.anticipoPaymentId, pago.id)).limit(1)
    if (!p) return { convertida: false, motivo: 'pago sin propuesta' }
    const r = await convertir(p)
    // Un pago se aprueba una sola vez, así que llegar aquí con el proyecto ya
    // hecho significa que Mike lo creó a mano y el cliente pagó además por la
    // pasarela (tenía el checkout abierto): puede ser plata por devolver.
    if (r.motivo === YA_CONVERTIDA) {
      await sendPush('Revisa este anticipo: puede ser un pago doble', `Entró por la pasarela, pero "${p.titulo}" ya era un proyecto.`, {
        priority: 5,
        tags: 'warning',
        click: `${SITE_URL}/admin/plano/${p.id}`,
      }).catch(() => {})
    }
    return r
  } catch (e) {
    return { convertida: false, motivo: causaSinDatos(e) }
  }
}
