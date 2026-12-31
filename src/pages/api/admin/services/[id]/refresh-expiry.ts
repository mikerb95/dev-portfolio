import type { APIRoute } from 'astro'
import { db } from '../../../../../db'
import { projectServices } from '../../../../../db/schema'
import { eq } from 'drizzle-orm'
import { comprobarDominio } from '../../../../../lib/vencimientos/db'

// Consulta la fecha de expiración real del dominio vía RDAP y la guarda en renewalDate.
// El middleware ya exige sesión válida en /api/admin/*.
export const POST: APIRoute = async ({ params }) => {
  const id = Number(params.id)
  if (!id) return new Response(JSON.stringify({ error: 'id inválido' }), { status: 400 })

  const row = await db
    .select({ id: projectServices.id, nombre: projectServices.name, url: projectServices.url, vence: projectServices.renewalDate })
    .from(projectServices)
    .where(eq(projectServices.id, id))
    .get()

  if (!row) return new Response(JSON.stringify({ error: 'no encontrado' }), { status: 404 })

  const r = await comprobarDominio(row)
  if (!r.dominio) {
    return new Response(JSON.stringify({ error: 'No se pudo derivar un dominio de la URL o el nombre.' }), { status: 422 })
  }
  if (!r.vence) {
    return new Response(
      JSON.stringify({ error: `El registro no respondió por ${r.dominio}. La fecha se queda como estaba.`, domain: r.dominio }),
      { status: 422 },
    )
  }

  return new Response(
    JSON.stringify({ ok: true, domain: r.dominio, renewalDate: r.vence.toISOString(), cambio: r.cambia, registrador: r.registrador }),
    { status: 200 },
  )
}
