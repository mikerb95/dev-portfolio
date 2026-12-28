// A dónde vuelve el admin después de iniciar sesión.
//
// Un aviso de ntfy abre una sección concreta del panel (/admin/asesor/12). Sin
// sesión, ese destino se perdía en el login y todo terminaba en /admin. Ahora
// viaja dentro del callbackUrl: /entrar?next=/admin/asesor/12.
//
// Módulo puro: lo usan el middleware y /entrar.

const BASE = 'https://panel.invalid'
const RUTA_PANEL = /^\/(admin|cobrar|remote)(\/|$)/

/**
 * Solo rutas del propio panel; cualquier otra cosa cae en /admin. `next` llega
 * por la URL: sin esto /entrar sería un redirector abierto, con la credibilidad
 * de haber pasado por el login real. Se valida ya resuelta, para que
 * `/admin/../otra` o `/\otro.com` no se cuelen.
 */
export function destinoPanel(crudo: unknown): string {
  if (typeof crudo !== 'string' || !crudo.startsWith('/')) return '/admin'
  try {
    const url = new URL(crudo, BASE)
    if (url.origin !== BASE || !RUTA_PANEL.test(url.pathname)) return '/admin'
    return `${url.pathname}${url.search}${url.hash}`
  } catch {
    return '/admin'
  }
}

/** /entrar con el destino a cuestas; a secas cuando es el inicio del panel. */
export function entrarHacia(destino: unknown): string {
  const ruta = destinoPanel(destino)
  return ruta === '/admin' ? '/entrar' : `/entrar?next=${encodeURIComponent(ruta)}`
}

export const urlDeLogin = (callbackUrl: string): string =>
  `/login?callbackUrl=${encodeURIComponent(callbackUrl)}`
