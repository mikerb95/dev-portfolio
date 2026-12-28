// Persistencia de anomalías con anti-fatiga: una anomalía no se vuelve a insertar
// ni a alertar mientras haya otra igual abierta (sin reconocer) de menos de 24h.
// Evita repetir el mismo aviso en cada corrida del cron.
//
// Qué es "igual" depende del tipo. En un pico, la categoría: antes bastaba con
// que hubiera CUALQUIER pico abierto, así que uno de bots por la mañana callaba
// uno de inyección por la tarde. En rutas y países nuevos sigue siendo el tipo a
// secas, a propósito: un escáner inventa rutas sin fin y cada una sería un aviso.
//
// Y ninguna abierta silencia a otra mucho mayor: si lo de ahora triplica lo ya
// avisado, dejó de ser lo mismo.

import { and, gte, sql } from 'drizzle-orm'
import { db } from '../../db'
import { securityAnomalies } from '../../db/schema'
import type { Anomaly } from './anomaly'

const DEDUPE_MS = 24 * 3_600_000
/** Cuántas veces mayor que la abierta tiene que ser para volver a avisar. */
export const FACTOR_ESCALADA = 3

export type AnomaliaAbierta = { kind: string; detail: string | null; observed: number | null }

/**
 * Con qué se compara una anomalía. La tabla no guarda la categoría, así que se
 * lee del texto (`'injection'`). No es una columna nueva porque la migración y
 * el código no llegan a la vez: en ese hueco el insert fallaría y las alertas se
 * quedarían mudas.
 */
function claveDe(a: { kind: string; detail: string | null }): string {
  return a.kind === 'spike' ? `spike:${/eventos '([^']+)'/.exec(a.detail ?? '')?.[1] ?? ''}` : a.kind
}

/** Las que ameritan aviso, dadas las que ya están abiertas (pura). */
export function anomaliasNuevas(encontradas: Anomaly[], abiertas: AnomaliaAbierta[]): Anomaly[] {
  const avisado = new Map<string, number>()
  for (const o of abiertas) {
    const k = claveDe(o)
    avisado.set(k, Math.max(avisado.get(k) ?? 0, o.observed ?? 0))
  }
  return encontradas.filter((a) => {
    const antes = avisado.get(claveDe(a))
    return antes === undefined || (antes > 0 && a.observed >= antes * FACTOR_ESCALADA)
  })
}

/**
 * Inserta las anomalías que no estén ya abiertas y devuelve las realmente
 * nuevas (las que ameritan alerta). Marca `notified=true` en las nuevas.
 */
export async function persistAnomalies(anomalies: Anomaly[], now = new Date()): Promise<Anomaly[]> {
  if (anomalies.length === 0) return []
  const since = new Date(now.getTime() - DEDUPE_MS)

  const abiertas = await db
    .select({
      kind: securityAnomalies.kind,
      detail: securityAnomalies.detail,
      observed: securityAnomalies.observed,
    })
    .from(securityAnomalies)
    .where(and(gte(securityAnomalies.at, since), sql`${securityAnomalies.acknowledged} = 0`))

  const fresh = anomaliasNuevas(anomalies, abiertas)
  if (fresh.length === 0) return []

  await db.insert(securityAnomalies).values(
    fresh.map((a) => ({
      at: now,
      kind: a.kind,
      zScore: a.zScore,
      baseline: a.baseline,
      observed: a.observed,
      detail: a.detail,
      notified: true,
      acknowledged: false,
    }))
  )
  return fresh
}
