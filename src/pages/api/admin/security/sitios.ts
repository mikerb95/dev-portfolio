import type { APIRoute } from 'astro'
import { eq } from 'drizzle-orm'
import { db } from '../../../../db'
import { projects, securitySites } from '../../../../db/schema'
import { nuevoSecretoIngest } from '../../../../lib/computo/firma'
import { encrypt } from '../../../../lib/crypto'
import { recordAdminEvent } from '../../../../lib/security/events'

// Qué proyectos pueden reportar sus avisos de seguridad y con qué clave. La
// sesión admin la exige el middleware (/api/admin).

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  })

async function leer(request: Request): Promise<{ projectId: number; activo?: unknown } | null> {
  const cuerpo = await request.json().catch(() => null)
  const projectId = Number(cuerpo?.projectId)
  return Number.isInteger(projectId) && projectId > 0 ? { projectId, activo: cuerpo.activo } : null
}

/**
 * Emite la clave de un proyecto, o la rota si ya tenía. En claro solo existe en
 * esta respuesta: se guarda cifrada y ningún endpoint la vuelve a mostrar.
 */
export const POST: APIRoute = async ({ request }) => {
  const cuerpo = await leer(request)
  if (!cuerpo) return json(400, { error: 'proyecto inválido' })
  const { projectId } = cuerpo

  const [proyecto] = await db.select({ slug: projects.slug }).from(projects).where(eq(projects.id, projectId)).limit(1)
  if (!proyecto) return json(404, { error: 'proyecto no encontrado' })

  const secreto = nuevoSecretoIngest()
  let secret: string
  try {
    secret = encrypt(secreto)
  } catch {
    return json(503, { error: 'el servidor no tiene ENCRYPTION_KEY' })
  }
  const [previo] = await db.select({ id: securitySites.projectId }).from(securitySites).where(eq(securitySites.projectId, projectId)).limit(1)
  await db
    .insert(securitySites)
    .values({ projectId, secret, createdAt: new Date() })
    .onConflictDoUpdate({ target: securitySites.projectId, set: { secret, active: true } })
  await recordAdminEvent(request, previo ? 'sitio.clave_rotada' : 'sitio.clave_emitida', { statusCode: 201 })
  return json(201, { slug: proyecto.slug, secreto })
}

/** Deja de recibir los avisos de un proyecto, o vuelve a recibirlos, sin cambiar su clave. */
export const PATCH: APIRoute = async ({ request }) => {
  const cuerpo = await leer(request)
  if (!cuerpo || typeof cuerpo.activo !== 'boolean') return json(400, { error: 'se espera { projectId, activo }' })
  const filas = await db
    .update(securitySites)
    .set({ active: cuerpo.activo })
    .where(eq(securitySites.projectId, cuerpo.projectId))
    .returning({ id: securitySites.projectId })
  if (!filas.length) return json(404, { error: 'ese proyecto no reporta aquí' })
  await recordAdminEvent(request, cuerpo.activo ? 'sitio.reanudado' : 'sitio.pausado')
  return json(200, { ok: true })
}
