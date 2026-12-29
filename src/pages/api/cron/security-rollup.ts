import type { APIRoute } from 'astro'
import { lt, sql } from 'drizzle-orm'
import { getSession } from 'auth-astro/server'
import { db } from '../../../db'
import { securityEvents, rateLimitBuckets, blockedIps, securityReports } from '../../../db/schema'
import { runAutoBlock } from '../../../lib/security/autoblock'
import { invalidateBlocklistCache } from '../../../lib/security/blocklist'
import {
  aggregateByCategory,
  baselineDe,
  estadoBloqueos,
  leerHistorial,
  leerVentana,
  lineaDeBloqueos,
  paisesConocidos,
  paisesDeVentana,
  rutasConocidas,
  rutasDeVentana,
  seriesPorHora,
  storeRollups,
  type EstadoBloqueos,
  type RawEvent,
} from '../../../lib/security/rollup'
import { CATEGORIAS_DE_ATAQUE } from '../../../lib/security/bloqueo-ataque'
import { detectSpikes, detectNewPatterns, detectGeoAnomalies, type Anomaly } from '../../../lib/security/anomaly'
import { persistAnomalies } from '../../../lib/security/anomaly-store'
import { isAllowedLogin } from '../../../lib/auth'
import { cronSecretOk } from '../../../lib/cron-auth'
import { sendEmail, sendPush } from '../../../lib/notify'
import { conRegistro } from '../../../lib/cron-runs'
import { siteUrl } from '../../../lib/site'
import { purgarEjecuciones } from '../../../lib/analista/ejecuciones'
import { purgarConversaciones } from '../../../lib/asistente/conversaciones'

// Cron de seguridad. Ejecuta, en orden: auto-block (Fase 2), purga por retención,
// rollups horarios/diarios y detección de anomalías con alertas (Fase 3).
// Disparado por cron-job.org (GET + Bearer CRON_SECRET), como el resto de crons.

const SITE_URL = siteUrl()

const EVENT_RETENTION_DAYS = 90
const REPORT_RETENTION_DAYS = 180

const HORA_MS = 3_600_000

/**
 * Eventos en una hora por debajo de los cuales un pico no merece un aviso. En la
 * semana real con que se calibró (22-29 sep 2026) la hora más movida tuvo 8: un
 * escáner suelto, ya bloqueado, no llega a 20.
 */
const PICO_MINIMO = 20

/** Detecta anomalías de los últimos 60 minutos frente al último mes. */
async function detectAnomalies(now: number, eventos: RawEvent[], estado: EstadoBloqueos | null): Promise<Anomaly[]> {
  const historial = await leerHistorial(now)
  const baseline = seriesPorHora(historial, now)

  // Los hits de IPs ya bloqueadas no son un ataque nuevo: son la defensa
  // funcionando. Alertar por su pico era ruido.
  const spikes = detectSpikes(
    aggregateByCategory(eventos)
      .filter((a) => a.category !== 'blocklist')
      .map((a) => ({ category: a.category, observed: a.count, baseline: baselineDe(baseline, a.category) })),
    3,
    PICO_MINIMO
  )
  const geo = detectGeoAnomalies(paisesDeVentana(eventos), paisesConocidos(historial))
  const patterns = detectNewPatterns(rutasDeVentana(eventos), rutasConocidas(historial), 10, estado?.porRuta)
  return [...spikes, ...geo, ...patterns]
}

async function runRollup() {
  const now = new Date()

  // 1) Auto-block de respaldo (honeypots + ráfagas de alta severidad). El
  //    bloqueo principal ya ocurre en el middleware, en el mismo request
  //    (RF-614); esto recoge lo que se le haya escapado por un fallo de escritura.
  const auto = await runAutoBlock(now)

  // 2) Purga de bloqueos vencidos (TTL cumplido) y buckets de rate limit viejos.
  await db.delete(blockedIps).where(lt(blockedIps.expiresAt, now))
  await db.delete(rateLimitBuckets).where(lt(rateLimitBuckets.resetAt, now))
  invalidateBlocklistCache()

  // 3) Rollups horarios/diarios (materializados para dashboards y baseline).
  await storeRollups(now.getTime())

  // 4) Detección de anomalías + persistencia con anti-fatiga. Mira los últimos 60
  //    minutos corridos, no la última hora cerrada: con esa, un ataque que
  //    empezaba a las 14:05 no se evaluaba hasta después de las 15:00.
  let freshAnomalies: Anomaly[] = []
  let estado: EstadoBloqueos | null = null
  try {
    const eventos = await leerVentana(now.getTime() - HORA_MS, now.getTime())
    estado = await estadoBloqueos(eventos, CATEGORIAS_DE_ATAQUE, now.getTime()).catch((e) => {
      console.error('[security-rollup] estado de bloqueos', e)
      return null
    })
    const found = await detectAnomalies(now.getTime(), eventos, estado)
    freshAnomalies = await persistAnomalies(found, now)
  } catch (e) {
    // Fail-soft: un fallo del detector no debe abortar la purga ni el auto-block.
    console.error('[security-rollup] anomalías', e)
  }

  // 5) Purga de eventos crudos por retención (después de rollups/anomalías, que
  //    los leen).
  const cutoff = new Date(now.getTime() - EVENT_RETENTION_DAYS * 86_400_000)
  await db.delete(securityEvents).where(lt(securityEvents.at, cutoff))

  // 5b) Análisis del analista de IA de más de 30 días. Guardan la tabla
  //     alias → IP de cada análisis: no hay motivo para conservarla. Fail-soft:
  //     que falle esta limpieza no debe tumbar el resto del cron.
  const analisisPurgados = await purgarEjecuciones(now).catch((e) => {
    console.error('[security-rollup] purga del analista', e)
    return 0
  })
  // 5c) Conversaciones del asistente del dashboard, con la misma retención.
  const conversacionesPurgadas = await purgarConversaciones(now).catch((e) => {
    console.error('[security-rollup] purga del asistente', e)
    return 0
  })

  // 5d) Avisos que reportaron otros proyectos.
  await db
    .delete(securityReports)
    .where(lt(securityReports.receivedAt, new Date(now.getTime() - REPORT_RETENTION_DAYS * 86_400_000)))
    .catch((e) => console.error('[security-rollup] purga de avisos de proyectos', e))

  // 6) Alertas. El overflow del auto-block es crítico (posible ataque
  //    distribuido → hace falta la capa 0 / WAF). Las anomalías nuevas se
  //    agrupan en una sola notificación (anti-fatiga ya aplicado en persist).
  if (auto.overflow > 0) {
    await sendPush(
      'Auto-block al tope',
      `${auto.overflow} IPs hostiles sin bloquear (tope alcanzado). Posible ataque distribuido.`,
      { priority: 5, tags: 'rotating_light', click: `${SITE_URL}/admin/security` }
    ).catch(() => {})
  }
  if (freshAnomalies.length > 0) {
    const lines = freshAnomalies.map((a) => `• ${a.detail}`)
    // Cada alerta dice si hubo respuesta: sin esta línea, "ruta sondeada N
    // veces" se leía como un ataque que nadie frenó.
    if (estado) lines.push(lineaDeBloqueos(estado))
    const subject = `Anomalía de seguridad detectada (${freshAnomalies.length})`
    await Promise.all([
      sendPush(subject, lines.join('\n'), {
        priority: 4,
        tags: 'warning',
        click: `${SITE_URL}/admin/security`,
      }),
      sendEmail(
        subject,
        `${subject}\n\n${lines.join('\n')}\n\nPanel: ${SITE_URL}/admin/security`,
        `<h2 style="font-family:system-ui">Anomalías de seguridad</h2><ul style="font-family:system-ui;font-size:14px">${freshAnomalies
          .map((a) => `<li>${a.detail}</li>`)
          .join('')}</ul><p><a href="${SITE_URL}/admin/security">Abrir panel →</a></p>`
      ),
    ]).catch(() => {})
  }

  return { ok: true, ...auto, anomalies: freshAnomalies.length, analisisPurgados, conversacionesPurgadas }
}

// Disparo por cron-job.org / Vercel cron.
export const GET: APIRoute = conRegistro('security-rollup', async ({ request }) => {
  if (!cronSecretOk(request.headers.get('authorization'))) {
    return new Response(JSON.stringify({ error: 'no autorizado' }), { status: 401 })
  }
  try {
    return new Response(JSON.stringify(await runRollup()), { status: 200 })
  } catch (err) {
    console.error('[security-rollup]', err)
    return new Response(JSON.stringify({ error: 'rollup fallido' }), { status: 500 })
  }
})
// Disparo manual desde /admin/security (fuera del guard de /api/admin → validamos aquí).
export const PUT: APIRoute = async ({ request }) => {
  const session = await getSession(request)
  const login = (session?.user as { login?: string } | undefined)?.login
  if (!session || (login && !isAllowedLogin(login))) {
    return new Response(JSON.stringify({ error: 'no autorizado' }), { status: 401 })
  }
  try {
    return new Response(JSON.stringify(await runRollup()), { status: 200 })
  } catch (err) {
    console.error('[security-rollup]', err)
    return new Response(JSON.stringify({ error: 'rollup fallido' }), { status: 500 })
  }
}
