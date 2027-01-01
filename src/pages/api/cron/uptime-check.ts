import type { APIRoute } from 'astro'
import { db } from '../../../db'
import { monitors, monitorChecks, monitorIncidents, appSettings } from '../../../db/schema'
import { and, eq, isNull, lt } from 'drizzle-orm'
import { getSession } from 'auth-astro/server'
import { probe, fetchSslExpiry } from '../../../lib/monitors'
import { sendEmail, sendPush } from '../../../lib/notify'
import { isAllowedLogin } from '../../../lib/auth'
import { sweepSessions } from '../../../lib/device-sessions'
import { sweepFpRooms } from '../../../lib/fingerprint'
import { cronSecretOk } from '../../../lib/cron-auth'
import { conRegistro, silenciosPorAvisar } from '../../../lib/cron-runs'
import { describirSilencio } from '../../../lib/cron-silencio'
import { siteUrl } from '../../../lib/site'
import { avisarRachaSiToca } from '../../../lib/racha-aviso'
import { diasHasta } from '../../../lib/fecha-co'
import { claveMarca, empeora, horaDeEntrega } from '../../../lib/vencimientos/avisos'
import { estadoDeFecha } from '../../../lib/vencimientos/reglas'
import type { Estado } from '../../../lib/vencimientos/tipos'

const SITE_URL = siteUrl()

const SSL_REFRESH_MS = 12 * 60 * 60 * 1000 // refresca SSL como máximo cada 12h
const CHECK_RETENTION_DAYS = 90

type Event =
  | { kind: 'down'; name: string; error: string }
  | { kind: 'recovery'; name: string; downSec: number }
  | { kind: 'ssl'; name: string; days: number }
  | { kind: 'cron'; texto: string }

const fmtDuration = (sec: number) => {
  if (sec < 60) return `${sec}s`
  if (sec < 3600) return `${Math.round(sec / 60)}min`
  if (sec < 86400) return `${Math.round((sec / 3600) * 10) / 10}h`
  return `${Math.round((sec / 86400) * 10) / 10}d`
}

async function runCheck() {
  const rows = await db
    .select()
    .from(monitors)
    .where(and(eq(monitors.active, true), eq(monitors.paused, false)))

  const events: Event[] = []
  const now = new Date()

  for (const m of rows) {
    const outcome = await probe({
      url: m.url,
      method: m.method,
      expectedStatus: m.expectedStatus,
      expectedText: m.expectedText,
      latencyThresholdMs: m.latencyThresholdMs,
    })

    // 1) Registrar el sondeo.
    await db.insert(monitorChecks).values({
      monitorId: m.id,
      at: now,
      ok: outcome.ok,
      statusCode: outcome.statusCode,
      responseMs: outcome.responseMs,
      error: outcome.error,
    })

    // 2) ¿Refrescar SSL? (caro: socket TLS) solo si toca.
    let sslExpiresAt = m.sslExpiresAt ?? null
    let sslCheckedAt = m.sslCheckedAt ?? null
    if (!sslCheckedAt || now.getTime() - sslCheckedAt.getTime() > SSL_REFRESH_MS) {
      const exp = await fetchSslExpiry(m.url)
      sslCheckedAt = now
      if (exp) sslExpiresAt = exp
    }

    // 3) Materializar estado del monitor.
    await db
      .update(monitors)
      .set({
        lastStatus: outcome.state,
        lastCheckedAt: now,
        lastResponseMs: outcome.responseMs,
        sslExpiresAt,
        sslCheckedAt,
        updatedAt: now,
      })
      .where(eq(monitors.id, m.id))

    // 4) Gestión de incidentes (un fallo abre, un éxito cierra).
    const [open] = await db
      .select()
      .from(monitorIncidents)
      .where(and(eq(monitorIncidents.monitorId, m.id), isNull(monitorIncidents.resolvedAt)))
      .limit(1)

    if (!outcome.ok) {
      if (!open) {
        await db.insert(monitorIncidents).values({
          monitorId: m.id,
          startedAt: now,
          cause: outcome.error,
          lastError: outcome.error,
          createdAt: now,
        })
        events.push({ kind: 'down', name: m.name, error: outcome.error ?? 'caída' })
      } else if (outcome.error && outcome.error !== open.lastError) {
        await db.update(monitorIncidents).set({ lastError: outcome.error }).where(eq(monitorIncidents.id, open.id))
      }
    } else if (open) {
      const durationSec = Math.round((now.getTime() - open.startedAt.getTime()) / 1000)
      await db.update(monitorIncidents).set({ resolvedAt: now, durationSec }).where(eq(monitorIncidents.id, open.id))
      events.push({ kind: 'recovery', name: m.name, downSec: durationSec })
    }

    // 5) Alerta de SSL (dedup por estado en app_settings, igual que dominios).
    // Umbral propio, de 14 días: el alojamiento renueva entre 30 y 14 días antes,
    // y con el de los dominios cada renovación normal sonaba como un problema.
    const sslState = estadoDeFecha('certificado', sslExpiresAt, now.getTime())
    const key = claveMarca('certificado', m.id)!
    if (sslState && sslState !== 'ok') {
      const [prev] = await db.select().from(appSettings).where(eq(appSettings.key, key)).limit(1)
      if (empeora(sslState, (prev?.value as Estado | undefined) ?? undefined)) {
        events.push({ kind: 'ssl', name: m.name, days: diasHasta(sslExpiresAt!.getTime(), now.getTime()) })
      }
      await db
        .insert(appSettings)
        .values({ key, value: sslState, updatedAt: now })
        .onConflictDoUpdate({ target: appSettings.key, set: { value: sslState, updatedAt: now } })
    } else {
      await db.delete(appSettings).where(eq(appSettings.key, key))
    }
  }

  // 6) Purga de historial viejo.
  const cutoff = new Date(now.getTime() - CHECK_RETENTION_DAYS * 86_400_000)
  await db.delete(monitorChecks).where(lt(monitorChecks.at, cutoff))

  // 6b) Sesiones de admin: revoca inactivas (SESION_ADMIN_DIAS) y purga revocadas viejas.
  // Fail-open: un fallo aquí no debe tumbar el chequeo de monitores.
  await sweepSessions(now).catch((e) => console.error('[uptime-check] sweepSessions', e))

  // 6c) Salas del LAB de fingerprinting: purga las vencidas (≤2h de vida).
  await sweepFpRooms(now).catch((e) => console.error('[uptime-check] sweepFpRooms', e))

  // 6d) Crons en silencio: el vigilante de la bitácora viaja aquí porque este
  // es el único cron con DOS disparadores independientes (Vercel a diario y
  // cron-job.org cada 10 min). Si uno de los dos se cae, el otro sigue trayendo
  // al vigilante, incluido el caso de que lo caído sea este mismo cron - un
  // detector de silencio que solo corre cuando todo va bien no detecta nada.
  const silencios = await silenciosPorAvisar(now)
  for (const s of silencios) events.push({ kind: 'cron', texto: describirSilencio(s) })

  // 7) Notificar (solo transiciones, no cada sondeo).
  const resumen = {
    ok: true as const,
    monitors: rows.length,
    events: events.length,
    cronsEnSilencio: silencios.length,
  }
  // De noche, el empujón de la racha de aprendizaje (no toca la base fuera
  // de la franja; nunca lanza).
  await avisarRachaSiToca()
  if (events.length === 0) return resumen
  await notify(events, now)
  return resumen
}

async function notify(events: Event[], now: Date) {
  const downs = events.filter((e): e is Extract<Event, { kind: 'down' }> => e.kind === 'down')
  const recoveries = events.filter((e): e is Extract<Event, { kind: 'recovery' }> => e.kind === 'recovery')
  const ssls = events.filter((e): e is Extract<Event, { kind: 'ssl' }> => e.kind === 'ssl')
  const crons = events.filter((e): e is Extract<Event, { kind: 'cron' }> => e.kind === 'cron')

  const lines: string[] = []
  for (const e of downs) lines.push(`🔴 ${e.name} CAÍDO - ${e.error}`)
  for (const e of recoveries) lines.push(`🟢 ${e.name} recuperado (caído ${fmtDuration(e.downSec)})`)
  for (const e of ssls) lines.push(`⚠ SSL de ${e.name} ${e.days < 0 ? `vencido hace ${Math.abs(e.days)}d` : `vence en ${e.days}d`}`)
  for (const e of crons) lines.push(e.texto)

  const subject =
    downs.length > 0
      ? `🔴 ${downs.length} servicio${downs.length === 1 ? '' : 's'} caído${downs.length === 1 ? '' : 's'}`
      : recoveries.length > 0
        ? `🟢 ${recoveries.length} servicio${recoveries.length === 1 ? '' : 's'} recuperado${recoveries.length === 1 ? '' : 's'}`
        : ssls.length > 0
          ? `⚠ Alerta de certificados SSL`
          : `⏱ ${crons.length} tarea${crons.length === 1 ? '' : 's'} programada${crons.length === 1 ? '' : 's'} en silencio`

  // Un silencio de cron se investiga en la bitácora y un certificado por vencer
  // en Vencimientos, que dice qué hacer. El resto, en el panel de monitores.
  const soloCrons = crons.length === events.length
  const soloCertificados = ssls.length === events.length
  // Un certificado cambia de estado a medianoche y no hay nada que hacer a esa
  // hora: espera a las 8, como los demás vencimientos. Una caída sale ya.
  const entrega = soloCertificados ? horaDeEntrega(now.getTime()) : undefined
  const panel = `${SITE_URL}${soloCrons ? '/automatizaciones' : soloCertificados ? '/admin/vencimientos' : '/admin/monitors'}`

  const text = `${subject}\n\n${lines.join('\n')}\n\nPanel: ${panel}`
  const html = `<h2 style="font-family:system-ui">Estado de servicios</h2><ul style="font-family:system-ui;font-size:14px">${lines
    .map((l) => `<li>${l}</li>`)
    .join('')}</ul><p><a href="${panel}">Abrir panel →</a></p>`

  await Promise.all([
    sendEmail(subject, text, html),
    sendPush(subject, lines.join('\n'), {
      priority: downs.length > 0 ? 5 : 4,
      tags: downs.length > 0
        ? 'rotating_light'
        : recoveries.length > 0
          ? 'white_check_mark'
          : soloCrons
            ? 'stopwatch'
            : 'warning',
      click: panel,
      delay: entrega ? String(entrega) : undefined,
    }),
  ])
}

// Disparado por cron-job.org (o Vercel cron) con GET + Authorization: Bearer CRON_SECRET.
export const GET: APIRoute = conRegistro('uptime-check', async ({ request }) => {
  if (!cronSecretOk(request.headers.get('authorization'))) {
    return new Response(JSON.stringify({ error: 'no autorizado' }), { status: 401 })
  }
  try {
    return new Response(JSON.stringify(await runCheck()), { status: 200 })
  } catch (err) {
    console.error('[uptime-check]', err)
    return new Response(JSON.stringify({ error: 'chequeo fallido' }), { status: 500 })
  }
})
// Disparo manual desde /admin/monitors (fuera del middleware de /api/admin → validamos sesión aquí).
export const PUT: APIRoute = async ({ request }) => {
  const session = await getSession(request)
  const login = (session?.user as { login?: string } | undefined)?.login
  if (!session || (login && !isAllowedLogin(login))) {
    return new Response(JSON.stringify({ error: 'no autorizado' }), { status: 401 })
  }
  try {
    return new Response(JSON.stringify(await runCheck()), { status: 200 })
  } catch (err) {
    console.error('[uptime-check]', err)
    return new Response(JSON.stringify({ error: 'chequeo fallido' }), { status: 500 })
  }
}
