// Agregación de eventos crudos en rollups horarios/diarios. Los rollups
// alimentan los dashboards (sin escanear millones de filas crudas) y son la
// baseline para la detección de anomalías. Ver docs/plan-security-observability.

import { and, gte, inArray, lt, notInArray, sql } from 'drizzle-orm'
import { db } from '../../db'
import { blockedIps, securityEvents, securityRollups } from '../../db/schema'
import { AUDIT_CATEGORIES, isAuditCategory } from './audit'

export type RawEvent = {
  ip: string | null
  path: string
  category: string
  country: string | null
  hits: number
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

async function readRawWindow(fromMs: number, toMs: number): Promise<RawEvent[]> {
  const rows = await db
    .select({
      ip: securityEvents.ip,
      path: securityEvents.path,
      category: securityEvents.category,
      country: securityEvents.country,
      hits: securityEvents.hits,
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
 * Materializa el rollup de la hora ya cerrada (la anterior a `now`) y del día
 * en curso. Devuelve los agregados por categoría de esa hora (para anomalías).
 */
export async function storeRollups(now = Date.now()): Promise<CategoryAgg[]> {
  const hourStart = floorHour(now) - HOUR_MS
  const hourAggs = aggregateByCategory(await readRawWindow(hourStart, hourStart + HOUR_MS))
  await writeRollups('hour', hourStart, hourAggs)

  const dayStart = floorDay(now)
  const dayAggs = aggregateByCategory(await readRawWindow(dayStart, dayStart + DAY_MS))
  await writeRollups('day', dayStart, dayAggs)

  return hourAggs
}

/**
 * Baseline por categoría: cuenta de eventos en la MISMA hora-del-día durante los
 * últimos `days`, leída de los rollups horarios. Devuelve Map<categoría, series>.
 */
export async function hourlyBaselines(
  hourOfDayUtc: number,
  now = Date.now(),
  days = 30
): Promise<Map<string, number[]>> {
  const from = new Date(floorHour(now) - days * DAY_MS)
  // Excluye la hora YA CERRADA que estamos evaluando (su rollup ya se escribió),
  // para no meter la observación actual dentro de su propia baseline.
  const before = new Date(floorHour(now) - HOUR_MS)
  const rows = await db
    .select({ category: securityRollups.category, count: securityRollups.count, at: securityRollups.at })
    .from(securityRollups)
    .where(
      and(
        sql`${securityRollups.bucket} = 'hour'`,
        gte(securityRollups.at, from),
        lt(securityRollups.at, before),
        sql`cast(strftime('%H', ${securityRollups.at}, 'unixepoch') as integer) = ${hourOfDayUtc}`
      )
    )
  const map = new Map<string, number[]>()
  for (const r of rows) {
    const arr = map.get(r.category) ?? []
    arr.push(r.count)
    map.set(r.category, arr)
  }
  return map
}

/** Países vistos históricamente como top de un rollup (para geo-anomalías). */
export async function knownCountries(now = Date.now(), days = 30): Promise<Set<string>> {
  const from = new Date(floorHour(now) - days * DAY_MS)
  const before = new Date(floorHour(now) - HOUR_MS) // excluye la hora evaluada
  const rows = await db
    .select({ c: securityRollups.topCountry })
    .from(securityRollups)
    .where(and(gte(securityRollups.at, from), lt(securityRollups.at, before), sql`${securityRollups.topCountry} is not null`))
  return new Set(rows.map((r) => r.c).filter((c): c is string => !!c))
}

/** Rutas más sondeadas en la hora ya cerrada (para patrones nuevos). */
export async function currentTopPaths(now = Date.now(), limit = 20): Promise<{ path: string; count: number }[]> {
  const hourStart = floorHour(now) - HOUR_MS
  const rows = await db
    .select({ path: securityEvents.path, count: sql<number>`coalesce(sum(${securityEvents.hits}), 0)` })
    .from(securityEvents)
    .where(
      and(
        gte(securityEvents.at, new Date(hourStart)),
        lt(securityEvents.at, new Date(hourStart + HOUR_MS)),
        // Mismo criterio que aggregateByCategory: la baseline de rutas sale de
        // los rollups, que ya excluyen la auditoría, así que sin esto cada
        // acción del panel aparecería como "patrón nuevo". Tampoco cuentan los
        // hits de IPs YA bloqueadas (category='blocklist'): un escáner que
        // sigue barriendo tras su 403 generaba avisos de "ruta nueva" que
        // parecían ataques sin respuesta, cuando ya estaba fuera.
        notInArray(securityEvents.category, [...AUDIT_CATEGORIES, 'blocklist'])
      )
    )
    .groupBy(securityEvents.path)
    .orderBy(sql`2 desc`)
    .limit(limit)
  return rows.map((r) => ({ path: r.path, count: Number(r.count) }))
}

/** Rutas vistas como top histórico (baseline acotada para patrones nuevos). */
export async function knownTopPaths(now = Date.now(), days = 30): Promise<Set<string>> {
  const from = new Date(floorHour(now) - days * DAY_MS)
  const before = new Date(floorHour(now) - HOUR_MS) // excluye la hora evaluada
  const rows = await db
    .select({ p: securityRollups.topPath })
    .from(securityRollups)
    .where(and(gte(securityRollups.at, from), lt(securityRollups.at, before), sql`${securityRollups.topPath} is not null`))
  return new Set(rows.map((r) => r.p).filter((p): p is string => !!p))
}

/** Top de países por eventos high/critical en la hora ya cerrada (para geo). */
export async function currentGeoTop(now = Date.now()): Promise<{ country: string; count: number }[]> {
  const hourStart = floorHour(now) - HOUR_MS
  const rows = await db
    .select({ country: securityEvents.country, count: sql<number>`coalesce(sum(${securityEvents.hits}), 0)` })
    .from(securityEvents)
    .where(
      and(
        gte(securityEvents.at, new Date(hourStart)),
        lt(securityEvents.at, new Date(hourStart + HOUR_MS)),
        sql`${securityEvents.severity} in ('high','critical')`,
        sql`${securityEvents.category} <> 'blocklist'`,
        sql`${securityEvents.country} is not null`
      )
    )
    .groupBy(securityEvents.country)
    .orderBy(sql`2 desc`)
  return rows
    .filter((r): r is { country: string; count: number } => !!r.country)
    .map((r) => ({ country: r.country, count: Number(r.count) }))
}

export type EstadoRuta = { ips: number; bloqueadas: number }

export type EstadoBloqueos = {
  /** Por ruta de la hora cerrada: orígenes distintos y cuántos tienen bloqueo vigente. */
  porRuta: Map<string, EstadoRuta>
  /** IPs que atacaron en la hora cerrada (sin contar lo pedido por otra página). */
  atacantes: number
  /** De ellas, cuántas NO tienen bloqueo vigente ahora (mías, buscadores, fallos). */
  sinBloqueo: number
  /** Bloqueos automáticos por ataque creados en la última hora, por duración. */
  nuevos24h: number
  nuevos7d: number
}

/**
 * Qué pasó con los atacantes de la hora cerrada: cuántos quedaron bloqueados y
 * por cuánto. Alimenta las alertas del cron, que antes decían "ruta sondeada N
 * veces" sin aclarar si hubo respuesta, y eso se leía como un ataque libre.
 */
export async function estadoBloqueos(now = Date.now(), categorias: string[]): Promise<EstadoBloqueos> {
  const hourStart = floorHour(now) - HOUR_MS
  const ahora = Math.floor(now / 1000)
  const enHora = and(
    gte(securityEvents.at, new Date(hourStart)),
    lt(securityEvents.at, new Date(hourStart + HOUR_MS)),
    inArray(securityEvents.category, categorias)
  )
  const bloqueada = sql`${securityEvents.ip} in (select ip from blocked_ips where expires_at > ${ahora})`

  const [rutas, [totales], [nuevos]] = await Promise.all([
    db
      .select({
        path: securityEvents.path,
        ips: sql<number>`count(distinct ${securityEvents.ip})`,
        bloqueadas: sql<number>`count(distinct case when ${bloqueada} then ${securityEvents.ip} end)`,
      })
      .from(securityEvents)
      .where(enHora)
      .groupBy(securityEvents.path),
    db
      .select({
        atacantes: sql<number>`count(distinct ${securityEvents.ip})`,
        sinBloqueo: sql<number>`count(distinct case when not (${bloqueada}) then ${securityEvents.ip} end)`,
      })
      .from(securityEvents)
      .where(and(enHora, sql`${securityEvents.severity} <> 'low'`, sql`coalesce(${securityEvents.ruleId}, '') <> 'honeypot.navegador'`)),
    db
      .select({
        d1: sql<number>`coalesce(sum(case when ${blockedIps.expiresAt} - ${blockedIps.createdAt} <= 172800 then 1 else 0 end), 0)`,
        d7: sql<number>`coalesce(sum(case when ${blockedIps.expiresAt} - ${blockedIps.createdAt} > 172800 then 1 else 0 end), 0)`,
      })
      .from(blockedIps)
      .where(and(gte(blockedIps.createdAt, new Date(now - HOUR_MS)), sql`${blockedIps.ruleId} like 'ataque.%'`)),
  ])

  return {
    porRuta: new Map(rutas.map((r) => [r.path, { ips: Number(r.ips), bloqueadas: Number(r.bloqueadas) }])),
    atacantes: Number(totales?.atacantes ?? 0),
    sinBloqueo: Number(totales?.sinBloqueo ?? 0),
    nuevos24h: Number(nuevos?.d1 ?? 0),
    nuevos7d: Number(nuevos?.d7 ?? 0),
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
