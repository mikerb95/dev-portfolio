import type { AstroCookies } from 'astro'

/** Cookies del JWT de Auth.js: sin prefijo en http (dev), con `__Secure-` en https. */
export const AUTH_COOKIES = ['authjs.session-token', '__Secure-authjs.session-token'] as const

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
