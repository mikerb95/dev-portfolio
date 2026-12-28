import { encode, getToken } from '@auth/core/jwt'
import type { AstroCookies } from 'astro'
import { SESION_ADMIN_DIAS } from './auth'

/** Cookies del JWT de Auth.js: sin prefijo en http (dev), con `__Secure-` en https. */
export const AUTH_COOKIES = ['authjs.session-token', '__Secure-authjs.session-token'] as const

const VIDA_SEG = SESION_ADMIN_DIAS * 24 * 60 * 60
const RENOVAR_TRAS_SEG = 24 * 60 * 60

/**
 * Borra el JWT de Auth.js del navegador cuando se revoca una sesión.
 *
 * El `secure` no es decorativo: el navegador descarta entero cualquier
 * `Set-Cookie` de un nombre con prefijo `__Secure-` que no traiga el atributo
 * `Secure`, también el que la borra. Sin él la cookie revocada sobrevivía y el
 * panel quedaba en un bucle /admin → /entrar?revoked=1 → /admin.
 */
export function borrarCookiesDeAuth(cookies: Pick<AstroCookies, 'delete'>): void {
  for (const name of AUTH_COOKIES) {
    cookies.delete(name, { path: '/', secure: name.startsWith('__Secure-') })
  }
}

/**
 * Le devuelve a la cookie su plazo completo, como mucho una vez al día.
 *
 * Auth.js la renueva en cada lectura, pero `getSession` de auth-astro descarta
 * ese `Set-Cookie`: vencía a los 30 días del LOGIN aunque el panel se usara a
 * diario. Se vuelve a firmar el mismo contenido (`sid`, `authTime`), así que es
 * la misma sesión: se revoca igual y no cuenta como un login reciente.
 *
 * Solo se llama con la sesión ya comprobada: renovar una revocada le alargaría
 * la vida a una cookie robada. Nunca lanza; sin renovar dura lo que le quede.
 */
export async function renovarCookieDeAuth(
  request: Request,
  cookies: Pick<AstroCookies, 'has' | 'set'>,
  secret: string | undefined
): Promise<void> {
  try {
    // El mismo criterio de Auth.js para elegir el nombre, que además es la sal.
    const secure = new URL(request.url).protocol === 'https:'
    const name = AUTH_COOKIES[secure ? 1 : 0]
    if (!secret || !cookies.has(name)) return

    const token = await getToken({ req: request, secret, secureCookie: secure })
    if (!token?.iat || Date.now() / 1000 - token.iat < RENOVAR_TRAS_SEG) return

    cookies.set(name, await encode({ token, secret, salt: name, maxAge: VIDA_SEG }), {
      path: '/',
      httpOnly: true,
      sameSite: 'lax',
      secure,
      maxAge: VIDA_SEG,
    })
  } catch {
    // Accesorio: la sesión ya está comprobada y el panel abre igual.
  }
}
