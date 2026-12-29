// Escritura del asistente: el alta de un cliente completa (RF-226). Lo que eran
// cinco pantallas (cliente, proyecto, hitos, cuentas de cobro y portal) sale en
// una sola tarjeta y se crea con un solo "Aprobar". Con `clienteId`, la misma
// acción crea solo el proyecto, los hitos y las cuentas de un cliente que ya
// está en el panel.
//
// Tres cosas que no se ven en el flujo:
//  · Los datos personales no están en el esquema. El correo, el celular, el
//    NIT, la dirección y la ciudad los escribe Mike en la tarjeta (campos.ts) y
//    llegan aquí por fuera de la conversación. Lo que se le devuelve al modelo
//    dice cuáles faltan, nunca cuánto valen; tampoco lleva el enlace de
//    invitación, porque quien lo tenga puede fijar la contraseña del cliente.
//  · El dinero lo reparte alta-cliente-reglas.ts, no el modelo.
//  · Lo que verá el cliente en su portal (título, descripción, hitos) no puede
//    llevar cifras: el valor acordado va en la nota interna del proyecto.
//
// Nunca toca un cliente, proyecto o cuenta que ya exista, no emite y no crea
// links de pago. Lo único que sale del panel es la invitación al portal, y solo
// si la casilla quedó marcada al aprobar (decisión de Mike, 28 dic 2026).
//
// Importa `src/db`: solo servidor.

import { eq, sql } from 'drizzle-orm'
import { z } from 'zod'
import { db } from '../../../db'
import { clients, clientUsers, projects } from '../../../db/schema'
import { crearAltaEn, type AltaCreada } from '../../alta-cliente'
import { clienteParecido, montoTexto, normalizarNombre, notaDeAlta, planDeAlta, slugProyecto, type PlanAlta } from '../../alta-cliente-reglas'
import { validateClient } from '../../clientes'
import { findClientByPhone } from '../../cobros-db'
import { parseDeudor, validateCuentaCobro, type CuentaCobroConfig, type Emisor } from '../../cuentas-cobro'
import { loadEmisorYConfig } from '../../cuentas-cobro-db'
import { causaSinDatos } from '../../db-errores'
import { fechaISOEnColombia, formatFechaCorta, parseFechaCalendario } from '../../fecha-co'
import { cargarReglas } from '../../plano/db'
import { audit } from '../../portal/audit'
import { inviteUser, isValidEmail } from '../../portal/invitations'
import { extraerCifras } from '../guardia'
import { dinero } from '../herramientas/tipos'
import { hayErrores, type CampoTarjeta, type DatosTarjeta, type ErroresTarjeta } from './campos'

export const NOMBRE_ALTA_CLIENTE = 'alta_cliente'

const FECHA = /^\d{4}-\d{2}-\d{2}$/
const fecha = () => z.string().regex(FECHA)

export const esquemaAlta = z.object({
  clienteId: z.number().int().positive().optional().describe('Id del cliente si YA existe (sale de la herramienta clientes). Si lo pasas, no pases cliente'),
  cliente: z
    .object({
      empresa: z.string().trim().min(1).max(120).optional().describe('Razón social o nombre del negocio'),
      contacto: z.string().trim().min(1).max(120).optional().describe('Nombre de la persona, si Mike lo dijo'),
    })
    .optional()
    .describe('Cliente NUEVO: la empresa, el contacto o los dos. Sin correo, celular, NIT ni dirección: Mike los escribe en la tarjeta'),
  proyecto: z.object({
    titulo: z.string().trim().min(1).max(120).describe('Título que se entienda solo en una lista: "Página web de Norte SAS", no "Página web"'),
    descripcion: z.string().trim().max(1000).optional().describe('Qué incluye, en una o dos frases y solo con lo que dijo Mike. La ve el cliente en su portal: sin dinero ni formas de pago'),
    inicio: fecha().optional().describe('Fecha de inicio AAAA-MM-DD, solo si Mike la dio'),
    fin: fecha().optional().describe('Fecha de entrega AAAA-MM-DD, solo si Mike la dio'),
  }),
  moneda: z.enum(['COP', 'USD']).optional().describe('COP por defecto. USD solo si Mike cobra en dólares'),
  valorTotal: z.number().positive().max(1_000_000_000).optional().describe('Valor total del proyecto en unidades de la moneda, tal como lo dijo Mike'),
  hitos: z
    .array(
      z.object({
        titulo: z.string().trim().min(1).max(120),
        fecha: fecha().optional().describe('AAAA-MM-DD, solo si Mike la dio'),
        descripcion: z.string().trim().max(500).optional(),
      })
    )
    .max(12)
    .optional()
    .describe('Hitos, solo si Mike los nombró. El cliente los ve en su portal. Si no, salen solos de los pagos'),
  pagos: z
    .array(
      z.object({
        cuando: z
          .string()
          .trim()
          .min(1)
          .max(120)
          .describe('"inicio" si es al firmar o anticipo; el título del hito que lo dispara; o "fecha" si va por calendario (cuotas mensuales), y entonces vence es obligatorio. El pago final, si Mike no dijo cuándo, va en "Publicación"'),
        porcentaje: z.number().positive().max(100).optional().describe('Porcentaje, si Mike lo dijo así ("mitad" es 50)'),
        valor: z.number().positive().max(1_000_000_000).optional().describe('Valor, si Mike lo dijo así'),
        vence: fecha().optional().describe('Fecha límite AAAA-MM-DD, solo si Mike la dio'),
        yaPagado: z.boolean().optional().describe('true solo si Mike dijo que ese pago ya entró'),
      })
    )
    // Cada pago son tres consultas dentro de la transacción, que en Turso tiene
    // los segundos contados.
    .max(8)
    .optional()
    .describe('Cómo paga, tal como lo dijo Mike. No calcules mitades ni restos: un pago sin porcentaje ni valor es "el resto". Si Mike no dijo cómo le pagan, omite este campo y el servidor usa su regla según el monto'),
  invitarAlPortal: z.boolean().optional().describe('true solo si Mike pidió invitarlo al portal. Deja la casilla marcada en la tarjeta; sin su correo no se puede'),
})

export type EntradaAlta = z.infer<typeof esquemaAlta>

export const DESCRIPCION_ALTA_CLIENTE =
  'Da de alta un cliente con todo lo que hace falta para arrancar: su ficha, un proyecto activo, los hitos y una cuenta de cobro en BORRADOR por cada pago. Sirve también para un proyecto nuevo de un cliente que ya existe (con clienteId). No se ejecuta sola: Mike ve todo en una tarjeta y decide. El correo, el celular, el NIT, la dirección y la ciudad los escribe Mike en la tarjeta: no los pidas ni los pases. El reparto de los pagos lo calcula el servidor. Busca antes al cliente con la herramienta clientes.'

export type VistaAlta = {
  tipo: 'alta'
  rotulo: 'Cliente nuevo' | 'Proyecto nuevo'
  cliente: { nombre: string; contacto: string | null }
  total: string | null
  /** Fichas con un nombre parecido. Se avisa, no se bloquea: puede ser otro. */
  parecidos: { nombre: string; enlace: string }[]
  /** Lo que Mike escribe en la tarjeta. Vacío si el cliente ya existe. */
  campos: CampoTarjeta[]
  proyecto: { titulo: string; descripcion: string | null; fechas: string | null }
  hitos: { titulo: string; descripcion: string | null; fecha: string | null }[]
  pagos: { concepto: string; valor: string; pct: number | null; estado: 'borrador' | 'ya pagado' | 'sin cuenta'; vence: string | null }[]
  /** De dónde salió el reparto, cuando no lo dijo Mike. */
  reglaPagos: string | null
  avisos: string[]
  faltantesParaEmitir: string[]
  boton: string
  nota: string
}

type Preparada =
  | { ok: true; entrada: EntradaAlta; moneda: 'COP' | 'USD'; plan: PlanAlta; nombre: string; emisor: Emisor; config: CuentaCobroConfig; vista: VistaAlta }
  | { ok: false; error: string }

const mal = (error: string) => ({ ok: false as const, error })

const camposDe = (e: EntradaAlta, conCuentas: boolean): CampoTarjeta[] => [
  { id: 'correo', etiqueta: 'Correo', tipo: 'correo' },
  { id: 'celular', etiqueta: 'Celular', tipo: 'telefono' },
  {
    id: 'documento',
    etiqueta: e.cliente?.empresa ? 'NIT' : 'Cédula o NIT',
    tipo: 'documento',
    ...(conCuentas ? { ayuda: 'Sin él no se pueden emitir las cuentas.' } : {}),
  },
  { id: 'direccion', etiqueta: 'Dirección', tipo: 'texto' },
  { id: 'ciudad', etiqueta: 'Ciudad', tipo: 'texto' },
  { id: 'invitar', etiqueta: 'Invitarlo al portal por correo al aprobar', tipo: 'casilla', marcada: e.invitarAlPortal === true },
]

/** Los pagos que se cobran con una cuenta: en pesos y todavía sin pagar. */
const porCobrar = (plan: PlanAlta, moneda: 'COP' | 'USD') => (moneda === 'COP' ? plan.pagos.filter((p) => !p.yaPagado) : [])

/** Qué falta para poder emitir las cuentas. Nombra el dato, nunca su valor. */
function faltantes(p: { plan: PlanAlta; moneda: 'COP' | 'USD'; emisor: Emisor }, deudor: ReturnType<typeof parseDeudor>): string[] {
  const [primera] = porCobrar(p.plan, p.moneda)
  if (!primera) return []
  return validateCuentaCobro({
    docType: 'cuenta_cobro',
    concept: primera.concepto,
    city: p.emisor.ciudad,
    items: [{ description: primera.concepto, quantity: 1, unitCents: Math.round(primera.monto * 100) }],
    emisor: p.emisor,
    deudor,
  })
}

/** Revisa la entrada contra la base y arma la tarjeta. No escribe nada. */
export async function prepararAlta(entrada: unknown): Promise<Preparada> {
  const parsed = esquemaAlta.safeParse(entrada ?? {})
  if (!parsed.success) return mal(parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; '))
  const e = parsed.data
  const moneda = e.moneda ?? 'COP'

  if (e.clienteId && e.cliente) return mal('Pasa clienteId (si ya existe) o cliente (si es nuevo), no los dos.')
  if (!e.clienteId && !e.cliente?.empresa && !e.cliente?.contacto) return mal('Falta quién es el cliente: el nombre de la empresa o el de la persona. Pregúntaselo a Mike.')

  const publicos = [e.proyecto.titulo, e.proyecto.descripcion, ...(e.hitos ?? []).flatMap((h) => [h.titulo, h.descripcion])]
  if (publicos.some((t) => t && extraerCifras(t).length)) {
    return mal('El título, la descripción y los hitos los ve el cliente en su portal: no pueden llevar cifras de dinero. El valor va en valorTotal y en pagos.')
  }

  const inicio = parseFechaCalendario(e.proyecto.inicio)
  const fin = parseFechaCalendario(e.proyecto.fin)
  if (e.proyecto.inicio && !inicio) return mal(`inicio: "${e.proyecto.inicio}" no es una fecha válida.`)
  if (e.proyecto.fin && !fin) return mal(`fin: "${e.proyecto.fin}" no es una fecha válida.`)
  if (inicio && fin && fin < inicio) return mal('La fecha de fin queda antes de la de inicio.')

  const [{ emisor, config }, reglas] = await Promise.all([loadEmisorYConfig(), cargarReglas()])
  const reparto = planDeAlta({ valorTotal: e.valorTotal, moneda, hitos: e.hitos, pagos: e.pagos, reglas })
  if (!reparto.ok) return reparto
  const { plan } = reparto
  const cobros = porCobrar(plan, moneda)

  const avisos: string[] = []
  let nombre: string
  let deudor: ReturnType<typeof parseDeudor>
  let parecidos: VistaAlta['parecidos'] = []
  if (e.clienteId) {
    const [ficha] = await db
      .select({ nombre: clients.name, empresa: clients.company, billingInfo: clients.billingInfo })
      .from(clients)
      .where(eq(clients.id, e.clienteId))
      .limit(1)
    if (!ficha) return mal(`No existe ningún cliente con id ${e.clienteId}. Búscalo con la herramienta clientes.`)
    nombre = ficha.empresa || ficha.nombre
    deudor = parseDeudor(ficha.nombre, ficha.empresa, ficha.billingInfo)
    const suyos = await db.select({ titulo: projects.title }).from(projects).where(eq(projects.clientId, e.clienteId))
    const igual = suyos.find((p) => normalizarNombre(p.titulo) === normalizarNombre(e.proyecto.titulo))
    if (igual) avisos.push(`${nombre} ya tiene un proyecto llamado "${igual.titulo}". Al aprobar se crea otro.`)
    if (e.invitarAlPortal) avisos.push('La invitación al portal de un cliente que ya existe no va en esta tarjeta: se manda desde Portal de clientes.')
  } else {
    nombre = e.cliente!.empresa || e.cliente!.contacto!
    // El NIT lo escribe Mike en esta misma tarjeta, que ya dice para qué sirve:
    // aquí solo interesa lo que falte de tu lado (los datos del emisor).
    deudor = { nombre, nit: 'en la tarjeta', direccion: '', ciudad: '' }
    const fichas = await db.select({ id: clients.id, nombre: clients.name, empresa: clients.company }).from(clients)
    parecidos = fichas
      .filter((f) => clienteParecido(e.cliente!, f))
      .slice(0, 3)
      .map((f) => ({ nombre: f.empresa && f.empresa !== f.nombre ? `${f.empresa} (${f.nombre})` : f.nombre, enlace: `/admin/clients#cliente-${f.id}` }))
  }

  if (moneda === 'USD' && plan.pagos.length) avisos.push('En dólares no se crean cuentas de cobro: los pagos quedan en la nota interna del proyecto.')
  if (plan.pagos.some((p) => p.yaPagado)) avisos.push('Lo que ya te pagó no genera cuenta: queda en la nota interna, sin registrarse como ingreso.')
  if (plan.total === null) avisos.push('Sin el valor del proyecto no se crean cuentas de cobro.')

  const fechas = [inicio ? `empieza el ${formatFechaCorta(inicio)}` : null, fin ? `termina el ${formatFechaCorta(fin)}` : null].filter(Boolean).join(' · ')
  const dia = (iso: string | null) => (iso ? formatFechaCorta(parseFechaCalendario(iso)) : null)

  return {
    ok: true,
    entrada: e,
    moneda,
    plan,
    nombre,
    emisor,
    config,
    vista: {
      tipo: 'alta',
      rotulo: e.clienteId ? 'Proyecto nuevo' : 'Cliente nuevo',
      cliente: { nombre, contacto: e.cliente?.empresa && e.cliente.contacto ? e.cliente.contacto : null },
      total: plan.total === null ? null : montoTexto(plan.total, moneda),
      parecidos,
      campos: e.clienteId ? [] : camposDe(e, cobros.length > 0),
      proyecto: { titulo: e.proyecto.titulo, descripcion: e.proyecto.descripcion || null, fechas: fechas || null },
      hitos: plan.hitos.map((h) => ({ titulo: h.titulo, descripcion: h.descripcion, fecha: dia(h.fecha) })),
      pagos: plan.pagos.map((p) => ({
        concepto: p.concepto,
        valor: montoTexto(p.monto, moneda),
        pct: p.pct,
        estado: p.yaPagado ? 'ya pagado' : moneda === 'COP' ? 'borrador' : 'sin cuenta',
        vence: dia(p.vence),
      })),
      reglaPagos: plan.deReglas ? 'No dijiste cómo te paga: este reparto es tu regla de Plano para este monto.' : null,
      avisos,
      faltantesParaEmitir: faltantes({ plan, moneda, emisor }, deudor),
      boton: 'Aprobar y crear',
      nota: cobros.length ? 'Las cuentas quedan en borrador: emitirlas y enviarlas sigue siendo tuyo.' : 'El proyecto no sale en el portafolio hasta que tú lo publiques.',
    },
  }
}

// ── Lo que Mike escribe en la tarjeta ───────────────────────────────────────

const texto = (datos: DatosTarjeta, id: string) => (typeof datos[id] === 'string' ? datos[id].trim() : '')

/** Los pares de facturación con las mismas etiquetas que propone el formulario de clientes. */
const facturacion = (e: EntradaAlta, datos: DatosTarjeta) => ({
  [e.cliente?.empresa ? 'NIT' : 'Cédula']: texto(datos, 'documento'),
  Dirección: texto(datos, 'direccion'),
  Ciudad: texto(datos, 'ciudad'),
})

/** Los datos de la tarjeta como los valida el formulario de clientes. */
const fichaDe = (e: EntradaAlta, datos: DatosTarjeta) =>
  validateClient({
    // Con empresa y contacto, `name` es la persona y `company` la empresa,
    // como en el resto del CRM. Con uno solo, ese va en `name`.
    name: e.cliente?.contacto || e.cliente?.empresa,
    company: e.cliente?.empresa,
    email: texto(datos, 'correo'),
    phone: texto(datos, 'celular'),
    billingInfo: facturacion(e, datos),
  })

/**
 * Revisa lo escrito en la tarjeta, campo por campo, con las reglas del
 * formulario de clientes. Los mensajes son para Mike y pueden nombrar otra
 * ficha: salen por la respuesta HTTP y no por la conversación.
 */
export async function validarDatosAlta(entrada: unknown, datos: DatosTarjeta): Promise<ErroresTarjeta | null> {
  const parsed = esquemaAlta.safeParse(entrada ?? {})
  // Con un cliente que ya existe la tarjeta no pide nada; una entrada inválida
  // la rechaza `ejecutar` con su propio error.
  if (!parsed.success || parsed.data.clienteId) return null

  const errores: ErroresTarjeta = {}
  const correo = texto(datos, 'correo')
  const celular = texto(datos, 'celular')
  const revisar = (id: string, payload: Record<string, unknown>) => {
    const r = validateClient({ name: 'x', ...payload })
    if ('error' in r) errores[id] = r.error
    return 'data' in r ? r.data : null
  }
  const conCorreo = revisar('correo', { email: correo })
  const conCelular = revisar('celular', { phone: celular })
  for (const id of ['documento', 'direccion', 'ciudad']) revisar(id, { billingInfo: { dato: texto(datos, id) } })
  // Al NIT solo se le pide parecer un número: los documentos de otros países
  // llevan letras, y el dígito de verificación va con guion o sin él.
  const documento = texto(datos, 'documento')
  if (documento && documento.replace(/\D/g, '').length < 5) errores.documento = 'Ese documento no parece un número completo'

  if (conCorreo?.email) {
    const [otra] = await db
      .select({ nombre: clients.name })
      .from(clients)
      .where(sql`lower(${clients.email}) = ${conCorreo.email.toLowerCase()}`)
      .limit(1)
    if (otra) errores.correo = `Ya es el correo de ${otra.nombre}`
  }
  if (conCelular?.phone) {
    // Es la llave con la que /cobrar encuentra la ficha: con dos iguales, un
    // cobro caería en el cliente que no es.
    const otra = await findClientByPhone(conCelular.phone)
    if (otra) errores.celular = `Ya es el celular de ${otra.name}`
  }

  if (datos.invitar === true && !errores.correo) {
    if (!correo) errores.correo = 'Para invitarlo al portal hace falta su correo'
    else if (!isValidEmail(correo)) errores.correo = 'El correo no tiene un formato válido'
    else {
      const [usuario] = await db.select({ id: clientUsers.id }).from(clientUsers).where(eq(clientUsers.email, correo.toLowerCase())).limit(1)
      if (usuario) errores.correo = 'Ese correo ya entra al portal con otro cliente'
    }
  }
  return hayErrores(errores) ? errores : null
}

// ── Crear ───────────────────────────────────────────────────────────────────

/** Invita al cliente recién creado. Nunca lanza: el alta ya quedó hecha. */
async function invitar(clienteId: number, correo: string, nombre: string | null): Promise<'enviada' | 'sin_enviar'> {
  try {
    const r = await inviteUser({ clientId: clienteId, email: correo, name: nombre, role: 'owner', invitedBy: 'asistente' })
    if (!r.ok) return 'sin_enviar'
    audit({ clientId: clienteId, action: 'invite.sent', detail: `${correo} · owner · desde el asistente` })
    return r.emailSent ? 'enviada' : 'sin_enviar'
  } catch (err) {
    console.error('[asistente] la invitación del alta falló:', causaSinDatos(err))
    return 'sin_enviar'
  }
}

/** Crea todo. Solo se llama tras la aprobación de Mike, con lo que escribió en la tarjeta. */
export async function crearAltaAprobada(entrada: unknown, datos: DatosTarjeta = {}) {
  // Se prepara otra vez: entre la propuesta y el clic pudo cambiar la base.
  const p = await prepararAlta(entrada)
  if (!p.ok) return p
  const { entrada: e, plan, moneda, emisor } = p

  let cliente: Parameters<typeof crearAltaEn>[1]['cliente']
  let ficha: { name: string; company: string | null; billingInfo: string | null } | null = null
  let correo: string | null = null
  const invita = !e.clienteId && datos.invitar === true
  if (e.clienteId) cliente = e.clienteId
  else {
    // El endpoint ya los revisó; se repite porque otra pestaña pudo crear una
    // ficha con ese celular en medio. Al modelo solo le llega qué campo fue.
    const errores = await validarDatosAlta(entrada, datos)
    const r = fichaDe(e, datos)
    if (errores || 'error' in r) {
      const cuales = errores ? Object.keys(errores).join(', ') : 'los datos'
      return mal(`No se creó nada: hay que corregir en la tarjeta ${cuales}. Vuelve a proponerla para que Mike lo revise.`)
    }
    ficha = r.data
    correo = r.data.email
    cliente = { ...r.data, portalEnabled: invita }
  }

  const hoy = fechaISOEnColombia(new Date())
  let creada: AltaCreada
  try {
    creada = await db.transaction((tx) =>
      crearAltaEn(
        tx,
        {
          cliente,
          proyecto: {
            slug: slugProyecto(e.proyecto.titulo, p.nombre),
            titulo: e.proyecto.titulo,
            descripcion: e.proyecto.descripcion || null,
            inicio: parseFechaCalendario(e.proyecto.inicio),
            fin: parseFechaCalendario(e.proyecto.fin),
            notaInterna: notaDeAlta(plan, moneda, hoy),
          },
          hitos: plan.hitos.map((h) => ({ titulo: h.titulo, descripcion: h.descripcion, fecha: parseFechaCalendario(h.fecha) })),
          cuentas: porCobrar(plan, moneda).map((pago) => ({
            concepto: pago.concepto,
            detalle: `${pago.concepto} del proyecto "${e.proyecto.titulo}".`,
            monto: pago.monto,
            vence: parseFechaCalendario(pago.vence),
          })),
          ciudad: emisor.ciudad || null,
        },
        p.config
      )
    )
  } catch (err) {
    const causa = causaSinDatos(err)
    console.error('[asistente] el alta de cliente falló:', causa)
    return mal(`No se pudo crear y no quedó nada a medias (${causa}). Los datos que Mike escribió siguen en su pantalla: si quiere reintentar, vuelve a proponer la misma alta.`)
  }

  const invitacion = invita && correo ? await invitar(creada.clienteId, correo, e.cliente?.contacto ?? null) : null
  const pagosCobrables = porCobrar(plan, moneda)
  const falta = ficha ? faltantes(p, parseDeudor(ficha.name, ficha.company, ficha.billingInfo)) : p.vista.faltantesParaEmitir
  const n = creada.cuentas.length
  const cuentas = n === 0 ? '' : n === 1 ? ' y 1 cuenta en borrador' : ` y ${n} cuentas en borrador`

  return {
    ok: true as const,
    datos: {
      hecho: true as const,
      resumen: e.clienteId ? `Proyecto "${e.proyecto.titulo}" creado para ${p.nombre}${n ? `, con${cuentas.slice(2)}` : ''}` : `${p.nombre} creado con su proyecto${cuentas}`,
      enlace: `/admin/projects/${creada.proyectoId}`,
      clienteId: creada.clienteId,
      proyectoId: creada.proyectoId,
      total: plan.total === null ? null : dinero(plan.total, moneda),
      cuentas: creada.cuentas.map((c, i) => ({
        id: c.id,
        numero: c.number,
        concepto: pagosCobrables[i]!.concepto,
        valor: dinero(c.totalCents / 100, 'COP'),
        enlace: `/admin/cuentas-cobro/${c.id}`,
      })),
      faltantesParaEmitir: falta,
      invitacion,
      siguientePaso: [
        invitacion === 'enviada' ? 'La invitación al portal ya salió a su correo.' : null,
        invitacion === 'sin_enviar' ? 'La invitación al portal NO salió por correo: díselo a Mike, se vuelve a mandar desde [Portal de clientes](/admin/portal).' : null,
        falta.length ? 'Antes de emitir las cuentas hay que completar lo que falta, en la ficha del cliente o en Ajustes.' : null,
        n ? 'Emitir y enviar cada cuenta lo hace Mike desde su enlace.' : null,
      ]
        .filter(Boolean)
        .join(' '),
    },
  }
}
