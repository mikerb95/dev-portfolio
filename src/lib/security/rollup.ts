// Agregación de eventos crudos en rollups horarios/diarios. Los rollups
// alimentan los dashboards (sin escanear millones de filas crudas) y son la
// baseline para la detección de anomalías. Ver docs/plan-security-observability.
//
// Costo: el cron corre cada pocos minutos y Turso factura filas ESCANEADAS. Por
// eso la detección hace dos lecturas y no una por pregunta: los eventos de la
// última hora (`leerVentana`) y los rollups horarios del último mes
// (`leerHistorial`). Todo lo demás se calcula de ahí con funciones puras.

import { and, gte, lt, sql } from 'drizzle-orm'
import { db } from '../../db'
import { blockedIps, securityEvents, securityRollups } from '../../db/schema'
import { isAuditCategory } from './audit'
import { claveDeRed } from './bloqueo-politica'

export type RawEvent = {
  ip: string | null
  path: string
  category: string
  country: string | null
  hits: number
  severity?: string
  ruleId?: string | null
}

export type CategoryAgg = {
  category: string
  count: number
  uniqueIps: number
  topPath: string | null
  topCountry: string | null
}

/** Devuelve la clave más frecuente de un mapa de pesos (o null si vacío). */
function topKey(weights: Map<string, number>): string | null {
  let best: string | null = null
  let bestW = -1
  for (const [k, w] of weights) {
    if (w > bestW) {
      best = k
      bestW = w
    }
  }
  return best
}

/**
 * Agrega eventos crudos por categoría (puro y testeable). `count` suma `hits`
 * (respetando la deduplicación de ráfagas); `uniqueIps` cuenta IPs distintas;
 * `topPath`/`topCountry` son los más frecuentes ponderados por hits.
 */
export function aggregateByCategory(events: RawEvent[]): CategoryAgg[] {
  const byCat = new Map<
    string,
    { count: number; ips: Set<string>; paths: Map<string, number>; countries: Map<string, number> }
  >()
  for (const e of events) {
    // El rastro de acciones legítimas no es tráfico hostil: agregarlo aquí lo
    // metería en la detección de anomalías, que leería mis días de mucho
    // trabajo en el panel como un ataque. Ver lib/security/audit.ts.
    if (isAuditCategory(e.category)) continue
    let g = byCat.get(e.category)
    if (!g) {
      g = { count: 0, ips: new Set(), paths: new Map(), countries: new Map() }
      byCat.set(e.category, g)
    }
    const hits = e.hits > 0 ? e.hits : 1
    g.count += hits
    if (e.ip) g.ips.add(e.ip)
    g.paths.set(e.path, (g.paths.get(e.path) ?? 0) + hits)
    if (e.country) g.countries.set(e.country, (g.countries.get(e.country) ?? 0) + hits)
  }
  return [...byCat.entries()].map(([category, g]) => ({
    category,
    count: g.count,
    uniqueIps: g.ips.size,
    topPath: topKey(g.paths),
    topCountry: topKey(g.countries),
  }))
}

const HOUR_MS = 3_600_000
const DAY_MS = 86_400_000

/** Inicio de la hora que contiene `t` (ms). */
export const floorHour = (t: number): number => Math.floor(t / HOUR_MS) * HOUR_MS
/** Inicio del día (UTC) que contiene `t` (ms). */
export const floorDay = (t: number): number => Math.floor(t / DAY_MS) * DAY_MS

/** Eventos crudos de [fromMs, toMs). */
export async function leerVentana(fromMs: number, toMs: number): Promise<RawEvent[]> {
  const rows = await db
    .select({
      ip: securityEvents.ip,
      path: securityEvents.path,
      category: securityEvents.category,
      country: securityEvents.country,
      hits: securityEvents.hits,
      severity: securityEvents.severity,
      ruleId: securityEvents.ruleId,
    })
    .from(securityEvents)
    .where(and(gte(securityEvents.at, new Date(fromMs)), lt(securityEvents.at, new Date(toMs))))
  return rows.map((r) => ({ ...r, hits: r.hits ?? 1 }))
}

/** Reescribe (idempotente) los rollups de un bucket para un instante `at`. */
async function writeRollups(bucket: 'hour' | 'day', atMs: number, aggs: CategoryAgg[]): Promise<void> {
  const at = new Date(atMs)
  await db
    .delete(securityRollups)
    .where(and(sql`${securityRollups.bucket} = ${bucket}`, sql`${securityRollups.at} = ${Math.floor(atMs / 1000)}`))
  if (aggs.length === 0) return
  await db.insert(securityRollups).values(
    aggs.map((a) => ({
      bucket,
      at,
      category: a.category,
      count: a.count,
      uniqueIps: a.uniqueIps,
      topPath: a.topPath,
      topCountry: a.topCountry,
    }))
  )
}

/**
 * Materializa el rollup de la hora ya cerrada (la anterior a `now`) y del día en
 * curso. La detección NO usa esta hora: mira los últimos 60 minutos corridos
 * (ver `security-rollup.ts`), para no enterarse de un ataque una hora tarde.
 */
export async function storeRollups(now = Date.now()): Promise<void> {
  const hourStart = floorHour(now) - HOUR_MS
  await writeRollups('hour', hourStart, aggregateByCategory(await leerVentana(hourStart, hourStart + HOUR_MS)))

  const dayStart = floorDay(now)
  await writeRollups('day', dayStart, aggregateByCategory(await leerVentana(dayStart, dayStart + DAY_MS)))
}

// ── Historial (la baseline) ─────────────────────────────────────────────────

export type FilaHistorial = {
  /** Inicio de la hora, en ms. */
  at: number
  category: string
  count: number
  topPath: string | null
  topCountry: string | null
}

export const DIAS_BASELINE = 30

/** Rollups horarios del último mes, sin las horas que pisa la ventana evaluada. */
export async function leerHistorial(now = Date.now(), dias = DIAS_BASELINE): Promise<FilaHistorial[]> {
  const filas = await db
    .select({
      at: securityRollups.at,
      category: securityRollups.category,
      count: securityRollups.count,
      topPath: securityRollups.topPath,
      topCountry: securityRollups.topCountry,
    })
    .from(securityRollups)
    .where(
      and(
        sql`${securityRollups.bucket} = 'hour'`,
        gte(securityRollups.at, new Date(floorHour(now) - dias * DAY_MS)),
        // La ventana de 60 minutos toca la hora en curso y la anterior: si
        // entraran en la baseline, el ataque se compararía consigo mismo.
        lt(securityRollups.at, new Date(floorHour(now) - HOUR_MS))
      )
    )
  return filas.map((f) => ({ ...f, at: f.at.getTime() }))
}

/**
 * Serie por categoría de la MISMA hora del día en cada día de historia, con cero
 * donde no hubo eventos (pura). Los ceros importan: antes solo se guardaban las
 * horas con actividad, así que una categoría que aparece una vez al mes tenía
 * una media igual a ese único día y su regreso nunca parecía raro.
 *
 * `dias` son los días de historia que hay de verdad: con el sistema recién
 * instalado, rellenar un mes de ceros convertiría la primera visita en alerta.
 */
export function seriesPorHora(
  historial: FilaHistorial[],
  now = Date.now(),
  maxDias = DIAS_BASELINE
): { dias: number; series: Map<string, number[]> } {
  const series = new Map<string, number[]>()
  if (historial.length === 0) return { dias: 0, series }
  // La hora que contiene el centro de la ventana de los últimos 60 minutos.
  const hora = floorHour(now - HOUR_MS / 2)
  const primera = Math.min(...historial.map((f) => f.at))
  const dias = Math.min(maxDias, Math.floor((hora - primera) / DAY_MS))
  if (dias < 1) return { dias: 0, series }
  for (const f of historial) {
    const atras = (hora - f.at) / DAY_MS
    if (!Number.isInteger(atras) || atras < 1 || atras > dias) continue
    const serie = series.get(f.category) ?? Array<number>(dias).fill(0)
    serie[atras - 1]! += f.count
    series.set(f.category, serie)
  }
  return { dias, series }
}

/** Baseline de una categoría: su serie, o ceros si nunca se vio a esta hora. */
export function baselineDe(h: { dias: number; series: Map<string, number[]> }, category: string): number[] {
  return h.series.get(category) ?? Array<number>(h.dias).fill(0)
}

const conocidos = (historial: FilaHistorial[], campo: 'topPath' | 'topCountry') =>
  new Set(historial.map((f) => f[campo]).filter((x): x is string => !!x))

/** Países y rutas que ya fueron los más frecuentes de alguna hora (pura). */
export const paisesConocidos = (h: FilaHistorial[]) => conocidos(h, 'topCountry')
export const rutasConocidas = (h: FilaHistorial[]) => conocidos(h, 'topPath')

// ── Ventana evaluada ────────────────────────────────────────────────────────

// Los hits de IPs YA bloqueadas no son un ataque nuevo: son la defensa
// funcionando. Un escáner que sigue barriendo tras su 403 generaba avisos de
// "ruta nueva" que parecían ataques sin respuesta, cuando ya estaba fuera. La
// auditoría queda fuera por lo mismo que en aggregateByCategory.
const esAtaqueNuevo = (e: RawEvent) => e.category !== 'blocklist' && !isAuditCategory(e.category)

function sumar<T extends string>(eventos: RawEvent[], clave: (e: RawEvent) => string | null, nombre: T) {
  const pesos = new Map<string, number>()
  for (const e of eventos) {
    const k = clave(e)
    if (k) pesos.set(k, (pesos.get(k) ?? 0) + (e.hits > 0 ? e.hits : 1))
  }
  return [...pesos]
    .sort((a, b) => b[1] - a[1])
    .map(([k, count]) => ({ [nombre]: k, count }) as Record<T, string> & { count: number })
}

/** Rutas más sondeadas de la ventana (pura). */
export function rutasDeVentana(eventos: RawEvent[], limite = 20): { path: string; count: number }[] {
  return sumar(eventos.filter(esAtaqueNuevo), (e) => e.path, 'path').slice(0, limite)
}

/** Países de la ventana por eventos de severidad alta o crítica (pura). */
export function paisesDeVentana(eventos: RawEvent[]): { country: string; count: number }[] {
  return sumar(
    eventos.filter((e) => esAtaqueNuevo(e) && (e.severity === 'high' || e.severity === 'critical')),
    (e) => e.country,
    'country'
  )
}

export type EstadoRuta = { ips: number; bloqueadas: number }

export type EstadoBloqueos = {
  /** Por ruta de la ventana: orígenes distintos y cuántos tienen bloqueo vigente. */
  porRuta: Map<string, EstadoRuta>
  /** Orígenes que atacaron en la ventana (sin lo pedido por otra página ni lo que solo se observa). */
  atacantes: number
  /** De ellos, cuántos NO tienen bloqueo vigente ahora (míos, buscadores, fallos). */
  sinBloqueo: number
  /** Bloqueos automáticos por ataque creados en la última hora, por duración. */
  nuevos24h: number
  nuevos7d: number
}

/** Cruza la ventana con las redes bloqueadas (pura). */
export function cruzarBloqueos(
  eventos: RawEvent[],
  bloqueadas: Set<string>,
  categorias: readonly string[]
): Pick<EstadoBloqueos, 'porRuta' | 'atacantes' | 'sinBloqueo'> {
  const porRuta = new Map<string, Set<string>>()
  const atacantes = new Set<string>()
  for (const e of eventos) {
    if (!categorias.includes(e.category)) continue
    const red = e.ip ? claveDeRed(e.ip) : null
    const ruta = porRuta.get(e.path) ?? new Set<string>()
    if (red) ruta.add(red)
    porRuta.set(e.path, ruta)
    if (red && e.severity !== 'low' && e.ruleId !== 'honeypot.navegador') atacantes.add(red)
  }
  const cuantas = (redes: Set<string>) => [...redes].filter((r) => bloqueadas.has(r)).length
  return {
    porRuta: new Map([...porRuta].map(([p, redes]) => [p, { ips: redes.size, bloqueadas: cuantas(redes) }])),
    atacantes: atacantes.size,
    sinBloqueo: atacantes.size - cuantas(atacantes),
  }
}

/**
 * Qué pasó con los atacantes de la ventana: cuántos quedaron bloqueados y por
 * cuánto. Alimenta las alertas del cron, que antes decían "ruta sondeada N
 * veces" sin aclarar si hubo respuesta, y eso se leía como un ataque libre.
 */
export async function estadoBloqueos(
  eventos: RawEvent[],
  categorias: readonly string[],
  now = Date.now()
): Promise<EstadoBloqueos> {
  const filas = await db
    .select({ ip: blockedIps.ip, creado: blockedIps.createdAt, vence: blockedIps.expiresAt, regla: blockedIps.ruleId })
    .from(blockedIps)
    .where(sql`${blockedIps.expiresAt} > ${Math.floor(now / 1000)}`)
  const nuevos = filas.filter((f) => f.creado.getTime() >= now - HOUR_MS && f.regla?.startsWith('ataque.'))
  const cortos = nuevos.filter((f) => f.vence.getTime() - f.creado.getTime() <= 2 * DAY_MS).length
  return {
    ...cruzarBloqueos(eventos, new Set(filas.map((f) => claveDeRed(f.ip))), categorias),
    nuevos24h: cortos,
    nuevos7d: nuevos.length - cortos,
  }
}

/** Línea de resumen de bloqueos para las alertas (pura). */
export function lineaDeBloqueos(e: Pick<EstadoBloqueos, 'atacantes' | 'sinBloqueo' | 'nuevos24h' | 'nuevos7d'>): string {
  const nuevos = e.nuevos24h + e.nuevos7d
  const partes = [
    nuevos === 0
      ? 'Sin bloqueos nuevos en la última hora.'
      : `Bloqueos nuevos en la última hora: ${nuevos} IP${nuevos === 1 ? '' : 's'} (${e.nuevos24h} por 24 h, ${e.nuevos7d} por 7 días).`,
  ]
  if (e.atacantes > 0) {
    partes.push(
      e.sinBloqueo === 0
        ? `Las ${e.atacantes} IPs que atacaron en la hora quedaron bloqueadas.`
        : `${e.sinBloqueo} de ${e.atacantes} IPs que atacaron NO están bloqueadas (tuyas, buscadores verificados o un fallo al escribir el bloqueo).`
    )
  }
  return partes.join(' ')
}
