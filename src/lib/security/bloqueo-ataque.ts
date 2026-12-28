// Bloqueo inmediato de una IP que toca una ruta de ataque (RF-614). Lo llama el
// middleware en el mismo request; la decisión de si toca bloquear vive en
// bloqueo-politica.ts (puro). Aquí solo está la escritura.

import { and, eq, gte, inArray, ne, or, sql } from 'drizzle-orm'
import { db } from '../../db'
import { blockedIps, securityEvents } from '../../db/schema'
import { THREAT_CATEGORY_LABELS } from './classify'
import { HONEYPOT_NAVEGADOR } from './sensor'
import { invalidateBlocklistCache, isAllowlisted } from './blocklist'
import { TTL_SEGUNDA_RUTA_SEC, VENTANA_HISTORIAL_DIAS, claveDeRed, ttlPorRutas } from './bloqueo-politica'
import { huellaDeRed } from './huella'

/** Categorías del clasificador: las únicas que cuentan como "ruta de ataque". */
export const CATEGORIAS_DE_ATAQUE = Object.keys(THREAT_CATEGORY_LABELS)

const MAX_RUTA = 300

export type BloqueoAtaque = { hasta: Date; ttlSec: number }

/**
 * Bloquea la IP 24 h por su primera ruta de ataque, o 7 días si ya atacó por
 * otra ruta. Nunca acorta un bloqueo vigente (un manual de 7 días no baja a
 * 24 h porque la IP vuelva a sondear).
 *
 * Dos fuentes de "ya atacó por otra ruta", porque cada una cubre el hueco de
 * la otra:
 *  · security_events de los últimos 90 días (su retención): sobrevive a que el
 *    bloqueo de 24 h venza y el cron purgue la fila de blocked_ips. Una IP que
 *    vuelve a la semana con otra ruta se lleva 7 días.
 *  · la fila de blocked_ips, comparada DENTRO del upsert: un escáner dispara
 *    varias rutas en el mismo segundo y el registro del evento anterior quizá
 *    aún no se escribió. La comparación atómica en SQLite no tiene esa carrera.
 *
 * Los eventos de severidad baja no cuentan: son los que pidió otra página (ver
 * sensor.ts) y los de reglas que solo observan (ver classify.ts), y un visitante
 * inocente no debe llegar a la semana por ellos.
 * Puede lanzar: el llamador lo traga (fail-open).
 */
export async function bloquearPorAtaque(
  input: { ip: string; ruta: string; ruleId: string },
  now = new Date()
): Promise<BloqueoAtaque | null> {
  if (!input.ip || isAllowlisted(input.ip)) return null
  const ruta = input.ruta.slice(0, MAX_RUTA)
  const red = claveDeRed(input.ip)
  const desde = new Date(now.getTime() - VENTANA_HISTORIAL_DIAS * 86_400_000)

  const previas = await db
    .selectDistinct({ path: securityEvents.path })
    .from(securityEvents)
    .where(
      and(
        // En IPv6 el historial es el de la red: se busca por su huella. En IPv4
        // la IP basta, y evita leer dos índices en el caso normal.
        red === input.ip
          ? eq(securityEvents.ip, input.ip)
          : or(eq(securityEvents.ip, input.ip), eq(securityEvents.ipHash, huellaDeRed(input.ip)!)),
        gte(securityEvents.at, desde),
        inArray(securityEvents.category, CATEGORIAS_DE_ATAQUE),
        ne(securityEvents.severity, 'low'),
        sql`coalesce(${securityEvents.ruleId}, '') <> ${HONEYPOT_NAVEGADOR}`
      )
    )
    .limit(5)

  const ttlSec = ttlPorRutas(
    previas.map((p) => p.path.slice(0, MAX_RUTA)),
    ruta
  )
  const ahoraSec = Math.floor(now.getTime() / 1000)
  const semana = ahoraSec + TTL_SEGUNDA_RUTA_SEC

  const [fila] = await db
    .insert(blockedIps)
    .values({
      ip: red,
      reason: `ruta: ${ruta}`,
      ruleId: `ataque.${input.ruleId}`,
      hits: 1,
      createdAt: now,
      expiresAt: new Date((ahoraSec + ttlSec) * 1000),
      source: 'auto',
    })
    .onConflictDoUpdate({
      target: blockedIps.ip,
      set: {
        hits: sql`${blockedIps.hits} + 1`,
        // Otra ruta que la del bloqueo anterior → semana. Nunca se acorta.
        expiresAt: sql`max(${blockedIps.expiresAt}, case when coalesce(${blockedIps.reason}, '') <> excluded.reason then ${semana} else excluded.expires_at end)`,
        reason: sql`excluded.reason`,
        ruleId: sql`excluded.rule_id`,
      },
    })
    .returning({ expiresAt: blockedIps.expiresAt })

  invalidateBlocklistCache()
  if (!fila) return null
  return { hasta: fila.expiresAt, ttlSec: Math.round((fila.expiresAt.getTime() - now.getTime()) / 1000) }
}
