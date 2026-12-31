// Lectura de todo lo que puede vencer, y el refresco de la fecha de los
// dominios. Importa `src/db`: solo servidor.
//
// Cada fuente se lee por separado y, si una falla, se DICE cuál: en una página
// que existe para avisar, un dato que falta en silencio se lee como "todo bien".
//
// Costo en Turso (factura filas escaneadas): son tablas de decenas de filas y
// el estado de los sitios sale de `monitors`, ya materializado. Nada de aquí
// recorre `monitor_checks`.

import { and, eq, inArray, isNotNull, isNull, like, ne, or } from 'drizzle-orm'
import { db } from '../../db'
import { appSettings, clients, finances, interactions, invoices, monitorIncidents, monitors, projectMilestones, projects, projectServices } from '../../db/schema'
import { consultarRdap, extractDomain } from '../domains'
import { diaDeFecha } from '../fecha-co'
import type { Filas } from './armar'
import { PREFIJO } from './avisos'
import { anotarConsulta, leerRegistro, tocaConsultar, type FichaRdap, type RegistroRdap } from './rdap'
import { SEVERIDAD } from './reglas'
import type { Ciclo, Estado, Marcas } from './tipos'

/** Una sola fila JSON con lo último que se supo de cada dominio: no hace falta tabla ni migración. */
export const CLAVE_RDAP = 'dominios_rdap'

export const FUENTES = {
  proyectos: 'los proyectos',
  servicios: 'los dominios, servicios y llaves',
  monitores: 'los sitios y certificados',
  cobros: 'las cuentas por cobrar',
  libro: 'los ingresos pendientes',
  hitos: 'las entregas',
  seguimientos: 'los seguimientos',
  ajustes: 'los avisos ya enviados',
} as const
export type Fuente = keyof typeof FUENTES

export type Lectura = { filas: Filas; marcas: Marcas; fallas: Fuente[] }

const PREFIJOS = Object.values(PREFIJO)
const esMarca = (clave: string) => PREFIJOS.some((p) => clave.startsWith(`${p}:`))

export async function leerFilas(quiero: Fuente[] = Object.keys(FUENTES) as Fuente[]): Promise<Lectura> {
  const fallas: Fuente[] = []
  const leer = async <T>(fuente: Fuente, fn: () => Promise<T[]>): Promise<T[]> => {
    if (!quiero.includes(fuente)) return []
    try {
      return await fn()
    } catch (e) {
      console.error(`[vencimientos] ${fuente}`, e)
      if (!fallas.includes(fuente)) fallas.push(fuente)
      return []
    }
  }

  const [proyectos, servicios, monitores, incidentes, cobros, libro, hitos, seguimientos, ajustes] = await Promise.all([
    leer('proyectos', () => db.select({ id: projects.id, titulo: projects.title, estado: projects.status, url: projects.previewUrl }).from(projects)),
    // Columnas nombradas una por una: la bóveda (`secrets`, `username`) no sale de la base.
    leer('servicios', () =>
      db
        .select({
          id: projectServices.id,
          projectId: projectServices.projectId,
          nombre: projectServices.name,
          categoria: projectServices.category,
          proveedor: projectServices.provider,
          url: projectServices.url,
          costo: projectServices.cost,
          moneda: projectServices.currency,
          ciclo: projectServices.billingCycle,
          vence: projectServices.renewalDate,
          auto: projectServices.autoRenew,
        })
        .from(projectServices)
        .where(eq(projectServices.active, true))
    ),
    leer('monitores', () =>
      db
        .select({
          id: monitors.id,
          projectId: monitors.projectId,
          nombre: monitors.name,
          url: monitors.url,
          pausado: monitors.paused,
          estado: monitors.lastStatus,
          revisado: monitors.lastCheckedAt,
          ms: monitors.lastResponseMs,
          certificado: monitors.sslExpiresAt,
        })
        .from(monitors)
        .where(eq(monitors.active, true))
    ),
    leer('monitores', () =>
      db.select({ monitorId: monitorIncidents.monitorId, desde: monitorIncidents.startedAt }).from(monitorIncidents).where(isNull(monitorIncidents.resolvedAt))
    ),
    leer('cobros', () =>
      db
        .select({
          id: invoices.id,
          projectId: invoices.projectId,
          numero: invoices.number,
          doc: invoices.docType,
          moneda: invoices.currency,
          totalCents: invoices.totalCents,
          emitida: invoices.issuedAt,
          vence: invoices.dueAt,
          cliente: clients.name,
        })
        .from(invoices)
        .leftJoin(clients, eq(invoices.clientId, clients.id))
        .where(inArray(invoices.status, ['sent', 'overdue']))
    ),
    leer('libro', () =>
      db
        .select({ id: finances.id, projectId: finances.projectId, descripcion: finances.description, vence: finances.dueDate, cliente: clients.name })
        .from(finances)
        .leftJoin(clients, eq(finances.clientId, clients.id))
        .where(and(eq(finances.status, 'pendiente'), isNotNull(finances.dueDate)))
    ),
    leer('hitos', () =>
      db
        .select({ id: projectMilestones.id, projectId: projectMilestones.projectId, titulo: projectMilestones.title, vence: projectMilestones.dueAt })
        .from(projectMilestones)
        .where(and(ne(projectMilestones.status, 'completado'), isNotNull(projectMilestones.dueAt)))
    ),
    leer('seguimientos', () =>
      db
        .select({
          id: interactions.id,
          projectId: interactions.projectId,
          titulo: interactions.title,
          accion: interactions.nextAction,
          vence: interactions.dueDate,
          cliente: clients.name,
        })
        .from(interactions)
        .leftJoin(clients, eq(interactions.clientId, clients.id))
        .where(and(eq(interactions.done, false), isNotNull(interactions.dueDate)))
    ),
    leer('ajustes', () =>
      db
        .select({ key: appSettings.key, value: appSettings.value })
        .from(appSettings)
        .where(or(eq(appSettings.key, CLAVE_RDAP), like(appSettings.key, '%_alert:%')))
    ),
  ])

  const marcas: Marcas = {}
  for (const a of ajustes) if (esMarca(a.key) && a.value && a.value in SEVERIDAD) marcas[a.key] = a.value as Estado
  return {
    filas: {
      proyectos,
      servicios: servicios.map((s) => ({ ...s, ciclo: s.ciclo as Ciclo | null })),
      monitores,
      incidentes,
      cobros,
      libro,
      hitos,
      seguimientos,
      rdap: leerRegistro(ajustes.find((a) => a.key === CLAVE_RDAP)?.value),
    },
    marcas,
    fallas,
  }
}

async function guardarAjuste(key: string, value: string, ahora: Date) {
  await db.insert(appSettings).values({ key, value, updatedAt: ahora }).onConflictDoUpdate({ target: appSettings.key, set: { value, updatedAt: ahora } })
}

/**
 * Deja en la base exactamente las marcas de `nuevas` para los tipos dados.
 * Las de otros tipos ni se miran: las de certificados son de uptime-check.
 */
export async function guardarMarcas(previas: Marcas, nuevas: Marcas, prefijos: string[], ahora: Date): Promise<void> {
  const mia = (k: string) => prefijos.some((p) => k.startsWith(`${p}:`))
  for (const [k, estado] of Object.entries(nuevas)) if (mia(k) && previas[k] !== estado) await guardarAjuste(k, estado, ahora)
  const sobran = Object.keys(previas).filter((k) => mia(k) && !(k in nuevas))
  if (sobran.length) await db.delete(appSettings).where(inArray(appSettings.key, sobran))
}

type FilaDominio = { id: number; nombre: string; url: string | null; vence: Date | null }

async function registroActual(): Promise<RegistroRdap> {
  const [fila] = await db.select({ value: appSettings.value }).from(appSettings).where(eq(appSettings.key, CLAVE_RDAP)).limit(1)
  return leerRegistro(fila?.value)
}

/** Pregunta por un dominio y corrige su fecha si el registro dice otra. */
async function consultarYCorregir(s: FilaDominio, previa: FichaRdap | undefined, ahora: Date) {
  const dominio = extractDomain(s.url) ?? extractDomain(s.nombre)
  const r = dominio ? await consultarRdap(dominio) : null
  const guardada = s.vence?.getTime() ?? null
  const vence = r?.vence ?? null
  const ficha = anotarConsulta(previa, { vence: vence?.getTime() ?? null, registrador: r?.registrador ?? null, estados: r?.estados ?? [] }, guardada, ahora.getTime())
  const cambia = vence != null && (guardada == null || diaDeFecha(vence.getTime()) !== diaDeFecha(guardada))
  if (cambia) await db.update(projectServices).set({ renewalDate: vence, updatedAt: ahora }).where(eq(projectServices.id, s.id))
  return { dominio, vence, ficha, cambia, registrador: r?.registrador ?? null }
}

/** El botón de comprobar una fecha. Siempre pregunta, sin mirar cuándo fue la última vez. */
export async function comprobarDominio(s: FilaDominio, ahora = new Date()) {
  const registro = await registroActual()
  const r = await consultarYCorregir(s, registro[String(s.id)], ahora)
  registro[String(s.id)] = r.ficha
  await guardarAjuste(CLAVE_RDAP, JSON.stringify(registro), ahora)
  return r
}

/** Cuántas preguntas a la vez: rdap.org limita por IP y no hay ninguna prisa. */
const A_LA_VEZ = 3

/** Pregunta por los dominios que toca hoy. Lo llama el chequeo diario antes de decidir los avisos. */
export async function refrescarDominios(ahora = new Date()): Promise<{ consultados: number; corregidos: string[]; sinRespuesta: number }> {
  const [filas, registro] = await Promise.all([
    db
      .select({ id: projectServices.id, nombre: projectServices.name, url: projectServices.url, vence: projectServices.renewalDate })
      .from(projectServices)
      .where(and(eq(projectServices.category, 'domain'), eq(projectServices.active, true))),
    registroActual(),
  ])

  const cola = filas.filter(
    (s) => (extractDomain(s.url) ?? extractDomain(s.nombre)) && tocaConsultar(registro[String(s.id)], s.vence?.getTime() ?? null, ahora.getTime())
  )
  const corregidos: string[] = []
  let sinRespuesta = 0
  const consultados = cola.length
  const nuevas: RegistroRdap = {}
  await Promise.all(
    Array.from({ length: Math.min(A_LA_VEZ, cola.length) }, async () => {
      for (let s = cola.shift(); s; s = cola.shift()) {
        const r = await consultarYCorregir(s, registro[String(s.id)], ahora)
        nuevas[String(s.id)] = r.ficha
        if (r.cambia && r.dominio) corregidos.push(r.dominio)
        if (!r.vence) sinRespuesta++
      }
    })
  )

  if (consultados) {
    // Se queda solo lo de dominios que siguen activos: la fila no crece sin fin.
    const vivos = new Set(filas.map((s) => String(s.id)))
    const siguiente = Object.fromEntries(Object.entries({ ...registro, ...nuevas }).filter(([id]) => vivos.has(id)))
    await guardarAjuste(CLAVE_RDAP, JSON.stringify(siguiente), ahora)
  }
  return { consultados, corregidos, sinRespuesta }
}
