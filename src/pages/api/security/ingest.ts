import type { APIRoute } from 'astro'
import { waitUntil } from '@vercel/functions'
import { and, eq, gte, sql } from 'drizzle-orm'
import { db } from '../../../db'
import { projects, securityReports, securitySites } from '../../../db/schema'
import { verificarLote } from '../../../lib/computo/firma'
import { decrypt } from '../../../lib/crypto'
import { sendPush } from '../../../lib/notify'
import { recordSecurityEvent } from '../../../lib/security/events'
import { TIPOS_DE_AVISO, validarAviso } from '../../../lib/security/reporte'
import { siteUrl } from '../../../lib/site'

export const prerender = false

// Avisos de seguridad de los proyectos que eligieron reportarlos, nivel "solo
// aviso": tipo, gravedad y hora (docs/plan-skill-micro-siem.md §5). Hermano de
// /api/computo/ingest, y como él NO es fail-open: un aviso sin firma válida es
// alguien intentando despertarme de madrugada con el nombre de un cliente.

const MAX_BYTES = 2048
/** Un proyecto bajo ataque, o comprometido, no puede llenar mi celular ni la tabla. */
const TOPE_POR_HORA = 20

const responder = (status: number, cuerpo: unknown) =>
  new Response(JSON.stringify(cuerpo), {
    status,
    headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
  })

export const POST: APIRoute = async ({ request, clientAddress }) => {
  const slug = request.headers.get('x-siem-project')?.slice(0, 128) ?? ''
  if (!slug) return responder(400, { error: 'proyecto ausente' })
  if (Number(request.headers.get('content-length')) > MAX_BYTES) return responder(413, { error: 'aviso demasiado grande' })
  const cuerpoCrudo = await request.text()
  if (cuerpoCrudo.length > MAX_BYTES) return responder(413, { error: 'aviso demasiado grande' })

  const rechazar = (motivo: string) => {
    void recordSecurityEvent({
      classification: { category: 'api_abuse', severity: 'medium', ruleId: `siem_ingest_${motivo}` },
      ip: clientAddress,
      method: 'POST',
      path: '/api/security/ingest',
      query: `p=${slug}`,
      statusCode: 401,
      action: 'logged',
    })
    // El mismo 401 para todo: distinguirlos diría qué proyectos están vigilados.
    return responder(401, { error: 'no autorizado' })
  }

  try {
    const [sitio] = await db
      .select({ projectId: projects.id, titulo: projects.title, secreto: securitySites.secret, activo: securitySites.active })
      .from(projects)
      .innerJoin(securitySites, eq(securitySites.projectId, projects.id))
      .where(eq(projects.slug, slug))
      .limit(1)
    if (!sitio?.activo) return rechazar('proyecto_desconocido')

    const ahora = Date.now()
    const firma = verificarLote(
      request.headers.get('x-siem-timestamp'),
      request.headers.get('x-siem-signature'),
      cuerpoCrudo,
      decrypt(sitio.secreto),
      ahora,
    )
    if (firma !== 'ok') return rechazar(firma)

    let crudo: unknown = null
    try {
      crudo = JSON.parse(cuerpoCrudo)
    } catch {
      // `validarAviso(null)` ya es el 400.
    }
    const aviso = validarAviso(crudo, ahora)
    if (!aviso) return responder(400, { error: 'aviso inválido' })

    const [recientes] = await db
      .select({ n: sql<number>`count(*)` })
      .from(securityReports)
      .where(and(eq(securityReports.projectId, sitio.projectId), gte(securityReports.receivedAt, new Date(ahora - 3_600_000))))
    if (Number(recientes?.n ?? 0) >= TOPE_POR_HORA) return responder(429, { error: 'demasiados avisos' })

    const nuevos = await db
      .insert(securityReports)
      .values({
        id: `${sitio.projectId}:${aviso.id}`,
        projectId: sitio.projectId,
        kind: aviso.tipo,
        severity: aviso.gravedad,
        at: aviso.hora,
        receivedAt: new Date(ahora),
      })
      .onConflictDoNothing()
      .returning({ id: securityReports.id })

    // Un reintento de algo ya recibido no vuelve a sonar. Y el aviso al celular va
    // después de responder: el proyecto espera pocos segundos antes de reintentar.
    if (nuevos.length) {
      const push = sendPush(
        `Seguridad: ${sitio.titulo}`,
        `${TIPOS_DE_AVISO[aviso.tipo]} (${aviso.gravedad === 'critica' ? 'crítico' : 'grave'}).`,
        { priority: aviso.gravedad === 'critica' ? 5 : 4, tags: 'rotating_light', click: `${siteUrl()}/admin/security#proyectos` },
      ).catch((e) => console.error('[security/ingest] aviso al celular', e))
      try {
        waitUntil(push)
      } catch {
        // Fuera de Vercel no hace falta: el proceso sigue vivo.
      }
    }
    return responder(200, { ok: true, duplicado: nuevos.length === 0 })
  } catch (err) {
    // Base caída, migración sin aplicar o ENCRYPTION_KEY ausente: es culpa de este
    // lado, y con 503 el proyecto guarda el aviso y lo reintenta.
    console.error('[security/ingest]', err)
    return responder(503, { error: 'ingesta no disponible' })
  }
}
