// Verificación de rastreadores de buscadores (Google, Bing) por DNS inverso y
// directo, el método que ambos documentan. El User-Agent no vale como prueba:
// cualquier escáner puede decir que es Googlebot. Solo se consulta cuando un
// request que dice ser un buscador toca una ruta de ataque (rara vez), así que
// el coste de las dos consultas DNS no está en el camino del tráfico normal.
//
// Por qué importa: los buscadores siguen enlaces de terceros, y basta con que
// una web cualquiera enlace /wp-login.php de este sitio para que Googlebot lo
// pida. Bloquearlo una semana por eso desindexaría el sitio.

import { promises as dns } from 'node:dns'

const DOMINIOS_VALIDOS = ['.googlebot.com', '.google.com', '.search.msn.com']
const TIMEOUT_MS = 1_500
const CACHE_MS = 6 * 3_600_000
const CACHE_MAX = 2_000

export type VerificacionBuscador = 'verificado' | 'falso' | 'desconocido'

type Resolver = {
  reverse: (ip: string) => Promise<string[]>
  lookup: (host: string) => Promise<{ address: string }[]>
}

const resolverReal: Resolver = {
  reverse: (ip) => dns.reverse(ip),
  lookup: (host) => dns.lookup(host, { all: true }),
}

/** ¿El nombre DNS pertenece a Google o a Bing? Puro. */
export function esHostDeBuscador(host: string): boolean {
  const h = host.toLowerCase().replace(/\.$/, '')
  return DOMINIOS_VALIDOS.some((d) => h.endsWith(d))
}

const cache = new Map<string, { v: VerificacionBuscador; at: number }>()

function conTimeout<T>(p: Promise<T>): Promise<T> {
  return Promise.race([p, new Promise<T>((_, rej) => setTimeout(() => rej(new Error('timeout')), TIMEOUT_MS))])
}

/**
 * Verifica que la IP es de verdad de Google o de Bing: su nombre inverso debe
 * estar en un dominio suyo, y ese nombre debe resolver de vuelta a la misma IP.
 * Si el DNS no responde devuelve 'desconocido' (el llamador rechaza el request
 * sin bloquear la IP: fail-open, como todo el micro-SIEM).
 */
export async function verificarBuscador(ip: string, now = Date.now(), r: Resolver = resolverReal): Promise<VerificacionBuscador> {
  const previo = cache.get(ip)
  if (previo && now - previo.at < CACHE_MS) return previo.v
  let v: VerificacionBuscador
  try {
    const nombres = await conTimeout(r.reverse(ip))
    const candidato = nombres.find(esHostDeBuscador)
    if (!candidato) {
      v = 'falso'
    } else {
      const direcciones = await conTimeout(r.lookup(candidato))
      v = direcciones.some((d) => d.address === ip) ? 'verificado' : 'falso'
    }
  } catch (e) {
    // Sin registro PTR es un "no" (lo normal en un escáner); cualquier otro
    // fallo (timeout, DNS caído) es "no se sabe" y no se cachea.
    const code = (e as { code?: string }).code
    if (code === 'ENOTFOUND' || code === 'ENODATA') v = 'falso'
    else return 'desconocido'
  }
  if (cache.size >= CACHE_MAX) cache.clear()
  cache.set(ip, { v, at: now })
  return v
}

/** Solo para tests. */
export function _resetBuscadores(): void {
  cache.clear()
}
