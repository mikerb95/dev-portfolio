// Lista de bloqueo por IP con TTL obligatorio. El middleware la consulta en el
// camino caliente, así que la cacheamos en memoria (TTL corto) para no ir a
// Turso en cada request. Fail-open: si la lectura falla, NO se bloquea a nadie.
//
// Salvaguardas contra auto-DoS y contra dejar fuera al admin:
//  - Allowlist (SECURITY_IP_ALLOWLIST) nunca se bloquea, ni manual ni auto.
//  - La clave es la RED del origen (`claveDeRed`): la IPv4 exacta o el /64 de una
//    IPv6. Quien llama pasa la IP tal cual; la conversión se hace aquí dentro.
//  - TTL obligatorio: los bloqueos expiran solos; el cron purga los vencidos.
//  - Escalado de reincidencia: 1h → 24h → 7d (lo aplica el cron en Fase 2).
// Ver docs/plan-security-observability.md.

import { gt, inArray, sql } from 'drizzle-orm'
import { db } from '../../db'
import { blockedIps } from '../../db/schema'
import { serverEnv } from '../env'
import { claveDeRed } from './bloqueo-politica'

const CACHE_TTL_MS = 30_000

// Escalones de TTL por reincidencia (segundos).
export const BLOCK_TTL_STEPS_SEC = [3600, 86_400, 604_800] as const

/**
 * IPs que NUNCA se bloquean (la del admin, rangos de confianza).
 *
 * Se lee con `serverEnv` y no con `import.meta.env` a propósito: Vercel inyecta
 * las variables del proyecto solo en `process.env`, así que leyendo una sola
 * fuente la allowlist quedaba vacía en producción y la salvaguarda no existía
 * justo donde hace falta (el 10-sep-2026 el bloqueo masivo se llevó por delante
 * la IP del admin).
 */
function allowlist(): Set<string> {
  const raw = serverEnv('SECURITY_IP_ALLOWLIST') ?? ''
  return new Set(
    raw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .map(claveDeRed)
  )
}

export function isAllowlisted(ip: string | null | undefined): boolean {
  if (!ip) return false
  return allowlist().has(claveDeRed(ip))
}

// Cache por instancia de los bloqueos vigentes: IP → vencimiento (ms).
let cache: { ips: Map<string, number>; fetchedAt: number } = { ips: new Map(), fetchedAt: 0 }

/** Fuerza relectura en la próxima consulta (la usa el panel al bloquear/desbloquear). */
export function invalidateBlocklistCache(): void {
  cache = { ips: new Map(), fetchedAt: 0 }
}

async function activeBlocks(now = Date.now()): Promise<Map<string, number>> {
  if (now - cache.fetchedAt < CACHE_TTL_MS) return cache.ips
  const rows = await db
    .select({ ip: blockedIps.ip, expiresAt: blockedIps.expiresAt })
    .from(blockedIps)
    .where(gt(blockedIps.expiresAt, new Date(now)))
  cache = { ips: new Map(rows.map((r) => [r.ip, r.expiresAt.getTime()])), fetchedAt: now }
  return cache.ips
}

/**
 * Hasta cuándo está bloqueada la IP, o null si no lo está. Fail-open (null)
 * ante cualquier error, y la allowlist nunca cuenta como bloqueada. La página
 * de bloqueo enseña esta fecha al atacante.
 */
export async function bloqueoVigente(ip: string | null | undefined, now = Date.now()): Promise<Date | null> {
  if (!ip || isAllowlisted(ip)) return null
  try {
    const bloqueos = await activeBlocks(now)
    // La dirección exacta cubre las filas guardadas antes de usar la red.
    const hasta = bloqueos.get(claveDeRed(ip)) ?? bloqueos.get(ip)
    return hasta && hasta > now ? new Date(hasta) : null
  } catch {
    return null
  }
}

/**
 * ¿La IP está bloqueada ahora mismo? Fail-open (false) ante cualquier error, y
 * las IPs de la allowlist nunca cuentan como bloqueadas.
 */
export async function isBlocked(ip: string | null | undefined): Promise<boolean> {
  return (await bloqueoVigente(ip)) !== null
}

export type BlockInput = {
  ip: string
  reason?: string
  ruleId?: string
  /** TTL en segundos. Obligatorio en la práctica; por defecto el primer escalón. */
  ttlSec?: number
  source?: 'auto' | 'manual'
}

/**
 * Bloquea (o re-bloquea escalando el TTL) una IP. Respeta la allowlist. Devuelve
 * false si la IP está en la allowlist o es inválida. NUNCA lanza hacia fuera si
 * `swallow` está activo (uso desde el cron).
 */
export async function blockIp(input: BlockInput, now = new Date()): Promise<boolean> {
  const { reason, ruleId, source = 'manual' } = input
  if (!input.ip || isAllowlisted(input.ip)) return false
  const ip = claveDeRed(input.ip)
  const ttlSec = input.ttlSec ?? BLOCK_TTL_STEPS_SEC[0]
  const expiresAt = new Date(now.getTime() + ttlSec * 1000)
  await db
    .insert(blockedIps)
    .values({ ip, reason, ruleId, hits: 1, createdAt: now, expiresAt, source })
    .onConflictDoUpdate({
      target: blockedIps.ip,
      set: {
        hits: sql`${blockedIps.hits} + 1`,
        reason: reason ?? sql`${blockedIps.reason}`,
        ruleId: ruleId ?? sql`${blockedIps.ruleId}`,
        expiresAt,
      },
    })
  invalidateBlocklistCache()
  return true
}

/**
 * Bloquea una IP escalando el TTL según sus reincidencias previas (1h → 24h →
 * 7d). Lee los `hits` de la fila persistente (aunque el bloqueo anterior haya
 * expirado, la fila sobrevive hasta que el cron la purga) para elegir el
 * escalón. Es la lógica que compartían el cron (auto-block) y el bloqueo inline
 * de honeypots del middleware: un único punto para no divergir. Respeta la
 * allowlist vía `blockIp`. Puede lanzar (la consulta/insert) → el llamador
 * decide si lo traga (fail-open).
 */
export async function blockIpEscalated(
  input: Omit<BlockInput, 'ttlSec'>,
  now = new Date()
): Promise<boolean> {
  if (!input.ip || isAllowlisted(input.ip)) return false
  const [prev] = await db
    .select({ hits: blockedIps.hits })
    .from(blockedIps)
    .where(sql`${blockedIps.ip} = ${claveDeRed(input.ip)}`)
    .limit(1)
  return blockIp({ ...input, ttlSec: escalatedTtlSec(prev?.hits ?? 0) }, now)
}

/** Desbloquea una IP o una red (borra la fila). Idempotente. */
export async function unblockIp(ip: string): Promise<void> {
  await db.delete(blockedIps).where(inArray(blockedIps.ip, [ip, claveDeRed(ip)]))
  invalidateBlocklistCache()
}

/** Bloqueos vigentes (para el panel admin). */
export async function listActiveBlocks(now = Date.now()) {
  return db
    .select()
    .from(blockedIps)
    .where(gt(blockedIps.expiresAt, new Date(now)))
    .orderBy(sql`${blockedIps.createdAt} desc`)
}

/**
 * Escalón de TTL para la n-ésima reincidencia (0-indexado): 1h, 24h, 7d, y de
 * ahí en adelante 7d. Puro y testeable; lo usa el auto-block del cron (Fase 2).
 */
export function escalatedTtlSec(priorHits: number): number {
  const i = Math.min(Math.max(priorHits, 0), BLOCK_TTL_STEPS_SEC.length - 1)
  return BLOCK_TTL_STEPS_SEC[i]!
}
