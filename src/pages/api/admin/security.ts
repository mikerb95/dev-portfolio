import type { APIRoute } from 'astro'
import { eq, sql } from 'drizzle-orm'
import { db } from '../../../db'
import { securityAnomalies, securityReports } from '../../../db/schema'
import { blockIp, unblockIp, BLOCK_TTL_STEPS_SEC } from '../../../lib/security/blocklist'
import { blockAllAttackerIps } from '../../../lib/security/autoblock'
import { clientIp } from '../../../lib/device-info'
import { recordAdminEvent } from '../../../lib/security/events'

// TTLs permitidos para el bloqueo masivo: 24 h o 1 semana.
const BULK_TTLS = new Set<number>([86_400, 604_800])

// Mutaciones del panel de seguridad. Protegido por el middleware de /api/admin
// (auth + allowlist), así que aquí no re-validamos sesión.

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })

// Validación laxa de IP (IPv4 o IPv6). No es una frontera de seguridad; solo
// evita basura en la tabla.
const IP_RE = /^(\d{1,3}\.){3}\d{1,3}$|^[0-9a-fA-F:]+$/

export const POST: APIRoute = async ({ request }) => {
  const body = await request.json().catch(() => ({}))
  const action = typeof body?.action === 'string' ? body.action : ''

  if (action === 'block') {
    const ip = typeof body.ip === 'string' ? body.ip.trim() : ''
    if (!IP_RE.test(ip)) return json(400, { error: 'IP inválida' })
    const ttlSec = Number.isFinite(body.ttlSec) ? Number(body.ttlSec) : BLOCK_TTL_STEPS_SEC[0]
    const reason = typeof body.reason === 'string' ? body.reason.slice(0, 200) : 'bloqueo manual'
    const ok = await blockIp({ ip, reason, ttlSec, source: 'manual' })
    if (!ok) return json(409, { error: 'IP en allowlist o inválida' })
    await recordAdminEvent(request, 'blocklist.manual_block')
    return json(200, { ok: true })
  }

  if (action === 'block-all') {
    const ttlSec = Number(body.ttlSec)
    if (!BULK_TTLS.has(ttlSec)) return json(400, { error: 'ttlSec debe ser 86400 (24 h) o 604800 (1 semana)' })
    // La IP de quien pulsa viaja al bloqueo masivo para que nunca se incluya a
    // sí misma: el panel registra eventos de seguridad legítimos y sin esto el
    // botón puede dejar al operador fuera con un 403.
    const result = await blockAllAttackerIps(ttlSec, new Date(), {
      selfIp: clientIp(request.headers),
    })
    await recordAdminEvent(request, 'blocklist.block_all', { severity: 'medium' })
    return json(200, { ok: true, ...result })
  }

  if (action === 'unblock') {
    const ip = typeof body.ip === 'string' ? body.ip.trim() : ''
    if (!ip) return json(400, { error: 'IP requerida' })
    await unblockIp(ip)
    await recordAdminEvent(request, 'blocklist.unblock')
    return json(200, { ok: true })
  }

  if (action === 'ack') {
    const id = Number(body.id)
    if (!Number.isInteger(id)) return json(400, { error: 'id inválido' })
    await db.update(securityAnomalies).set({ acknowledged: true }).where(eq(securityAnomalies.id, id))
    return json(200, { ok: true })
  }

  if (action === 'ack-reporte') {
    if (typeof body.id !== 'string' || !body.id) return json(400, { error: 'id inválido' })
    await db.update(securityReports).set({ acknowledged: true }).where(eq(securityReports.id, body.id))
    return json(200, { ok: true })
  }

  return json(400, { error: 'acción desconocida' })
}
