import type { APIRoute } from 'astro'
import { getSession } from 'auth-astro/server'
import { isAllowedLogin } from '../../../lib/auth'
import { cronSecretOk } from '../../../lib/cron-auth'
import { conRegistro } from '../../../lib/cron-runs'
import { correrChequeo } from '../../../lib/vencimientos/chequeo'

// El nombre viene de cuando solo miraba dominios. Hoy revisa también servicios,
// llaves y cuentas de cobro, pero renombrarlo cortaría la bitácora y la
// vigilancia de silencio, que lo conocen por este nombre.

// Disparado por Vercel cron, que invoca con GET y añade Authorization: Bearer CRON_SECRET.
export const GET: APIRoute = conRegistro('domain-check', async ({ request }) => {
  if (!cronSecretOk(request.headers.get('authorization'))) {
    return new Response(JSON.stringify({ error: 'no autorizado' }), { status: 401 })
  }
  try {
    return new Response(JSON.stringify(await correrChequeo(false)), { status: 200 })
  } catch (err) {
    console.error('[domain-check]', err)
    return new Response(JSON.stringify({ error: 'chequeo fallido' }), { status: 500 })
  }
})

// Botón de probar los avisos, en /admin/vencimientos. Esta ruta queda fuera del middleware
// de /api/admin, así que validamos la sesión aquí mismo.
export const PUT: APIRoute = async ({ request }) => {
  const session = await getSession(request)
  const login = (session?.user as { login?: string } | undefined)?.login
  if (!session || (login && !isAllowedLogin(login))) {
    return new Response(JSON.stringify({ error: 'no autorizado' }), { status: 401 })
  }
  try {
    return new Response(JSON.stringify(await correrChequeo(true)), { status: 200 })
  } catch (err) {
    console.error('[domain-check]', err)
    return new Response(JSON.stringify({ error: 'chequeo fallido' }), { status: 500 })
  }
}
