// Crea de una vez lo que hace falta para arrancar con un cliente: su ficha, el
// proyecto, los hitos y las cuentas de cobro en borrador.
//
// Es una sola pieza para sus dos llamadores, que así no crean cosas distintas:
// el asistente del panel (asistente/escrituras/alta-cliente.ts) y Plano cuando
// entra el anticipo de una propuesta (plano/conversion.ts).
//
// Todo va en UNA transacción. Paso a paso, un error a mitad de camino dejaba el
// cliente y el proyecto sin sus cuentas, y el reintento chocaba con el `slug`
// de ese proyecto a medias: pasaba en Plano (comprobado el 28 dic 2026). Lo que
// sale del sitio (invitación, avisos) va después y lo hace cada llamador: con
// la transacción abierta nadie más puede escribir en la base, y no se la deja
// esperando a un correo.
//
// Este módulo SÍ toca la base; las cuentas y los nombres se deciden en
// alta-cliente-reglas.ts, que es puro.

import { eq, like, or } from 'drizzle-orm'
import { db } from '../db'
import { clients, projectMilestones, projects } from '../db/schema'
import { slugLibre } from './alta-cliente-reglas'
import type { CuentaCobroConfig } from './cuentas-cobro'
import { createCuentaCobro, type CuentaCobro } from './cuentas-cobro-db'

export type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0]

export type Alta = {
  /** El id de una ficha que ya existe, o los datos de la nueva. */
  cliente: number | Omit<typeof clients.$inferInsert, 'id' | 'createdAt'>
  proyecto: {
    /** El que se quiere; si está ocupado se usa el siguiente libre. */
    slug: string
    titulo: string
    descripcion: string | null
    inicio: Date | null
    fin: Date | null
    /** Lo acordado en dinero va aquí y no en la descripción: esa la ve el cliente. */
    notaInterna: string
  }
  /** Visibles para el cliente en su portal, en este orden. */
  hitos: { titulo: string; descripcion: string | null; fecha: Date | null }[]
  /** Un borrador por cada pago que falta. Montos en pesos: es un documento colombiano. */
  cuentas: { concepto: string; detalle: string; monto: number; vence: Date | null; contrato?: string; notas?: string | null }[]
  /** Ciudad de expedición. Sin ella los borradores no se pueden emitir. */
  ciudad: string | null
}

export type AltaCreada = { clienteId: number; proyectoId: number; cuentas: CuentaCobro[] }

/**
 * Escribe el alta dentro de una transacción ya abierta. `config` llega leída de
 * antes, para que la transacción dure lo menos posible.
 */
export async function crearAltaEn(tx: Tx, alta: Alta, config: CuentaCobroConfig, ahora = new Date()): Promise<AltaCreada> {
  let clienteId: number
  if (typeof alta.cliente === 'number') clienteId = alta.cliente
  else {
    const [fila] = await tx.insert(clients).values({ ...alta.cliente, createdAt: ahora }).returning({ id: clients.id })
    clienteId = fila!.id
  }

  const { proyecto } = alta
  const ocupados = await tx
    .select({ slug: projects.slug })
    .from(projects)
    .where(or(eq(projects.slug, proyecto.slug), like(projects.slug, `${proyecto.slug}-%`)))
  const [creado] = await tx
    .insert(projects)
    .values({
      slug: slugLibre(proyecto.slug, new Set(ocupados.map((p) => p.slug))),
      title: proyecto.titulo,
      description: proyecto.descripcion,
      status: 'activo',
      // Nunca sale solo en el portafolio: publicarlo es otra decisión.
      visible: false,
      clientId: clienteId,
      startDate: proyecto.inicio,
      endDate: proyecto.fin,
      internalNotes: proyecto.notaInterna,
      createdAt: ahora,
    })
    .returning({ id: projects.id })
  const proyectoId = creado!.id

  if (alta.hitos.length) {
    await tx.insert(projectMilestones).values(
      alta.hitos.map((h, i) => ({
        projectId: proyectoId,
        title: h.titulo,
        description: h.descripcion,
        dueAt: h.fecha,
        visibleToClient: true,
        sortOrder: i,
        createdAt: ahora,
      }))
    )
  }

  const cuentas: CuentaCobro[] = []
  for (const c of alta.cuentas) {
    cuentas.push(
      await createCuentaCobro(
        {
          clientId: clienteId,
          projectId: proyectoId,
          items: [{ description: `${c.concepto} · ${proyecto.titulo}`.slice(0, 300), quantity: 1, unitCents: Math.round(c.monto * 100) }],
          concept: c.detalle.slice(0, 500),
          city: alta.ciudad,
          contractRef: c.contrato ?? null,
          dueAt: c.vence,
          notes: c.notas ?? null,
        },
        ahora,
        { tx, config }
      )
    )
  }
  return { clienteId, proyectoId, cuentas }
}
