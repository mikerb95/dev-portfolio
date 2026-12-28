// Política de bloqueo inmediato por ataque (RF-614). Módulo puro: decide, sin
// tocar la base ni la red, qué se hace con un request que el clasificador marcó
// como hostil o que llega desde una IP ya bloqueada. Las consultas (sesión,
// IPs propias, DNS de buscadores, inserción en blocked_ips) llegan inyectadas
// como funciones perezosas, para que el orden de las comprobaciones sea a la
// vez el de su coste y el que prueban los tests.
//
// Regla: la primera ruta de ataque bloquea la IP 24 h; una segunda ruta
// distinta (o volver a atacar tras cumplir un bloqueo) la bloquea 7 días. Todo
// lo que puede ser yo, mi propio sitio o un tercero inocente pasa o se rechaza
// sin bloquear: ver `resolverAcceso`.

/** Primera ruta de ataque: un día. */
export const TTL_PRIMERA_RUTA_SEC = 86_400
/** Segunda ruta distinta, o reincidencia tras cumplir un bloqueo: una semana. */
export const TTL_SEGUNDA_RUTA_SEC = 604_800
/**
 * Con más de esto por delante, el bloqueo ya es de una semana y reescribirlo no
 * cambia nada. Un escáner bloqueado sigue disparando cientos de rutas, y cada una
 * costaba una consulta al historial, una escritura y releer la lista entera.
 */
export const RESTANTE_SIN_REESCRIBIR_SEC = TTL_SEGUNDA_RUTA_SEC - 86_400
/** Cuánto atrás se buscan rutas previas de la misma IP (la retención de security_events). */
export const VENTANA_HISTORIAL_DIAS = 90

/**
 * ¿Merece la IP una semana? Sí si antes atacó por una ruta distinta de la
 * actual. `previas` son las rutas de ataque ya registradas para la IP; puede
 * contener la actual (el registro del request en curso corre en paralelo).
 */
export function ttlPorRutas(previas: readonly string[], actual: string): number {
  return previas.some((p) => p !== actual) ? TTL_SEGUNDA_RUTA_SEC : TTL_PRIMERA_RUTA_SEC
}

/**
 * ¿Lo pidió una página y no una persona o un escáner? `Sec-Fetch-Site` lo
 * pone el navegador y la página no puede falsearlo:
 *  · `cross-site`: otra web lo incrustó (un `<img src=".../wp-login.php">`).
 *    Bloquear ahí dejaría fuera a quien abrió esa web, o a un salón entero
 *    detrás del mismo wifi, por algo que no hizo.
 *  · `same-origin` / `same-site`: lo pidió mi propio sitio. Si una página mía
 *    enlaza por error una ruta que el clasificador marca, el castigado sería
 *    cada visitante (y yo mismo).
 * `none` (la URL tecleada o un marcador) y la cabecera ausente (lo normal en un
 * escáner) sí se tratan como intento deliberado. Un escáner puede fingir
 * `cross-site`: esquiva el bloqueo de IP, pero su request se rechaza igual.
 */
export function pedidaPorOtraPagina(headers: Headers): boolean {
  const sitio = headers.get('sec-fetch-site')?.toLowerCase()
  return sitio === 'cross-site' || sitio === 'same-origin' || sitio === 'same-site'
}

/** Expande una IPv6 a sus 8 grupos (sin ceros a la izquierda). null si no es IPv6. */
function gruposIpv6(ip: string): string[] | null {
  if (!ip.includes(':')) return null
  const s = ip.split('%')[0]!.replace(/\/64$/, '').toLowerCase()
  // Con IPv4 embebida (`64:ff9b::1.2.3.4`) se compara la dirección exacta.
  if (s.includes('.')) return null
  const partes = s.split('::')
  if (partes.length > 2) return null
  const a = partes[0] ? partes[0].split(':') : []
  const b = partes.length === 2 && partes[1] ? partes[1].split(':') : []
  let grupos = a
  if (partes.length === 2) {
    const faltan = 8 - a.length - b.length
    if (faltan < 1) return null
    grupos = [...a, ...Array<string>(faltan).fill('0'), ...b]
  }
  if (grupos.length !== 8 || grupos.some((g) => !/^[0-9a-f]{1,4}$/.test(g))) return null
  return grupos.map((g) => g.replace(/^0+(?=.)/, ''))
}

/** IPv4 mapeada en IPv6 (`::ffff:1.2.3.4`) → `1.2.3.4`; el resto, igual. */
function normalizarIp(ip: string): string {
  const m = /^::ffff:(\d{1,3}(?:\.\d{1,3}){3})$/i.exec(ip.trim())
  return m ? m[1]! : ip.trim().toLowerCase()
}

/**
 * Con qué clave se bloquea, se cuenta y se recuerda a un origen. En IPv4, su
 * dirección. En IPv6, su red /64 (`2800:e2:1a80:1234::/64`): es lo mínimo que un
 * operador entrega a UN cliente, así que quien tiene una dirección tiene las
 * 2^64 del bloque. Con la dirección exacta, un atacante estrenaba una en cada
 * petición y ni el bloqueo ni el límite de peticiones lo alcanzaban nunca.
 *
 * Aplicarla dos veces da lo mismo, así que acepta tanto una IP como una clave
 * ya guardada. Lo que no reconoce lo devuelve tal cual.
 */
export function claveDeRed(ip: string): string {
  const x = normalizarIp(ip)
  const g = gruposIpv6(x)
  return g ? `${g.slice(0, 4).join(':')}::/64` : x
}

/**
 * ¿Son la misma conexión a efectos de "esta IP es mía"? En IPv4, la misma
 * dirección. En IPv6, la misma red /64: el operador asigna un /64 a la casa y
 * el sistema operativo estrena dirección dentro de él cada pocas horas
 * (direcciones temporales de privacidad), así que comparar la dirección exacta
 * dejaba de reconocerme en cuanto el equipo rotaba la suya.
 */
export function mismaRed(a: string | null | undefined, b: string | null | undefined): boolean {
  if (!a || !b) return false
  return claveDeRed(a) === claveDeRed(b)
}

/**
 * Rutas por las que una IP bloqueada puede seguir entrando: el login y el
 * aterrizaje tras él. Sin esto, si algún día me bloqueo por error, la única
 * puerta para demostrar que soy yo también estaría cerrada. Al entrar con
 * sesión, el middleware levanta el bloqueo de esa IP. Siguen con su propio
 * rate limit (30/min por IP), así que no abren una vía de fuerza bruta.
 */
export function esRutaDeEntrada(canonicalPath: string): boolean {
  return canonicalPath === '/login' || canonicalPath === '/entrar' || canonicalPath.startsWith('/api/auth/')
}

/**
 * Endpoints que llaman máquinas y que se autentican solos (secreto, firma o
 * token en el propio endpoint): crons, ingestas de CI y de proyectos vigilados,
 * webhooks de pago, el chequeo de salud que mira el rollback de CI y los
 * reportes de CSP. Una IP bloqueada puede llegar a ellos, y debe: las IPs de
 * GitHub Actions, Vercel o la pasarela son nubes compartidas donde la misma
 * dirección pudo usarla antes un escáner. Que pasen la blocklist no les abre
 * nada, porque sin credencial responden 401 igual que a cualquiera.
 */
const RUTAS_DE_MAQUINA = new Set([
  '/api/health',
  '/api/lab/ingest',
  '/api/computo/ingest',
  '/api/payments/webhook',
  '/api/managed/webhook',
  '/api/security/csp-report',
])

export function esRutaDeMaquina(canonicalPath: string): boolean {
  return canonicalPath.startsWith('/api/cron/') || RUTAS_DE_MAQUINA.has(canonicalPath)
}

/** User-Agent que dice ser el rastreador de Google o de Bing (falta verificarlo por DNS). */
export function diceSerBuscador(userAgent: string | null | undefined): boolean {
  return !!userAgent && /\b(googlebot|google-inspectiontool|bingbot|adidxbot)\b/i.test(userAgent)
}

export type ResultadoAcceso =
  | { accion: 'pasar'; desbloquear?: boolean }
  | { accion: 'rechazar' }
  | { accion: 'bloqueada'; hasta: Date | null; nuevo: boolean }

export type ContextoAcceso = {
  ip: string | null
  canonicalPath: string
  /** ¿El clasificador marcó este request? */
  amenaza: boolean
  /** Bloqueo vigente de la IP (null si no tiene). */
  vigente: Date | null
  headers: Headers
  /** `Authorization` válida contra CRON_SECRET: es una tarea mía. */
  maquinaAutenticada: () => boolean
  /** Hay una sesión admin válida en las cookies. */
  sesionAdmin: () => Promise<boolean>
  /** IP de una sesión admin de los últimos 30 días, de su misma red /64, o de la allowlist. */
  ipPropia: () => Promise<boolean>
  /** Verificación DNS del rastreador: sí, no, o no se pudo saber. */
  buscador: () => Promise<'verificado' | 'falso' | 'desconocido'>
  /** Reloj, para los tests. */
  ahora?: number
  /** Inserta o escala el bloqueo; devuelve hasta cuándo, o null si falló. */
  bloquear: () => Promise<Date | null>
}

/**
 * Qué hacer con un request hostil o con uno que llega desde una IP bloqueada.
 * Las comprobaciones van de la más barata a la más cara y se detienen en la
 * primera que decide. Nunca lanza: una comprobación que falla cuenta como "no"
 * salvo las que protegen al operador, que el llamador ya hace fallar hacia
 * "es mío" cuando corresponde.
 *
 * Orden y porqué:
 *  1. Sin IP no hay a quién bloquear: el ataque se rechaza, el resto pasa.
 *  2. Mis tareas autenticadas (CRON_SECRET) pasan siempre.
 *  3. Mi sesión admin o mis IPs recientes pasan siempre, y si la IP estaba
 *     bloqueada se desbloquea: es la salvaguarda contra el 10 sep 2026.
 *  4. Un ataque pedido por otra página se rechaza sin bloquear la IP.
 *  5. Un buscador verificado pasa (bloquearlo una semana hunde el SEO); si el
 *     DNS no responde, no se bloquea: se rechaza.
 *  6. Cualquier otro ataque bloquea (24 h o 7 días) y ve la página de bloqueo.
 *     Si ya tiene la semana casi entera por delante, ni siquiera se toca la base.
 *  7. Sin ataque, una IP bloqueada solo pasa por el login y por los
 *     endpoints de máquina; lo demás ve la página de bloqueo.
 */
export async function resolverAcceso(c: ContextoAcceso): Promise<ResultadoAcceso> {
  if (!c.amenaza && !c.vigente) return { accion: 'pasar' }
  if (!c.ip) return c.amenaza ? { accion: 'rechazar' } : { accion: 'pasar' }

  if (seguro(() => c.maquinaAutenticada(), false)) return { accion: 'pasar' }

  const mia = (await seguroAsync(c.sesionAdmin, false)) || (await seguroAsync(c.ipPropia, false))
  if (mia) return { accion: 'pasar', desbloquear: !!c.vigente }

  if (c.amenaza) {
    if (pedidaPorOtraPagina(c.headers)) {
      return c.vigente ? { accion: 'bloqueada', hasta: c.vigente, nuevo: false } : { accion: 'rechazar' }
    }
    if (diceSerBuscador(c.headers.get('user-agent'))) {
      const v = await seguroAsync(c.buscador, 'desconocido' as const)
      if (v === 'verificado') return { accion: 'pasar' }
      if (v === 'desconocido') {
        return c.vigente ? { accion: 'bloqueada', hasta: c.vigente, nuevo: false } : { accion: 'rechazar' }
      }
    }
    if (c.vigente && c.vigente.getTime() - (c.ahora ?? Date.now()) > RESTANTE_SIN_REESCRIBIR_SEC * 1000) {
      return { accion: 'bloqueada', hasta: c.vigente, nuevo: false }
    }
    const hasta = await seguroAsync(c.bloquear, null)
    return { accion: 'bloqueada', hasta: hasta ?? c.vigente, nuevo: !c.vigente }
  }

  // Sin ataque y con bloqueo vigente.
  if (esRutaDeEntrada(c.canonicalPath) || esRutaDeMaquina(c.canonicalPath)) return { accion: 'pasar' }
  if (diceSerBuscador(c.headers.get('user-agent'))) {
    if ((await seguroAsync(c.buscador, 'desconocido' as const)) === 'verificado') return { accion: 'pasar' }
  }
  return { accion: 'bloqueada', hasta: c.vigente, nuevo: false }
}

function seguro<T>(f: () => T, porDefecto: T): T {
  try {
    return f()
  } catch {
    return porDefecto
  }
}

async function seguroAsync<T>(f: () => Promise<T>, porDefecto: T): Promise<T> {
  try {
    return await f()
  } catch {
    return porDefecto
  }
}

const FECHA = new Intl.DateTimeFormat('es-CO', {
  timeZone: 'America/Bogota',
  dateStyle: 'long',
  timeStyle: 'short',
})
const FECHA_EN = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/Bogota',
  dateStyle: 'long',
  timeStyle: 'short',
})

const escapar = (s: string) => s.replace(/[&<>"']/g, (ch) => `&#${ch.charCodeAt(0)};`)

/**
 * Respuesta para quien ataca. A propósito es explícita: el objetivo es que se
 * note que el sitio se defiende, no esconderlo. No dice qué regla se disparó
 * ni qué ruta es trampa (OPSEC), solo que hubo bloqueo y hasta cuándo.
 *
 * `hasta = null` cubre dos casos: un ataque rechazado sin bloquear la IP (pedido
 * por otra página, o un buscador sin verificar) y un bloqueo cuya escritura
 * falló. En ambos el request se rechaza igual.
 */
export function respuestaDeBloqueo(opts: { hasta: Date | null; accept?: string | null; now?: Date }): Response {
  const now = opts.now ?? new Date()
  const hasta = opts.hasta && opts.hasta.getTime() > now.getTime() ? opts.hasta : null
  const titulo = hasta ? 'Acceso bloqueado' : 'Solicitud rechazada'
  const es = hasta
    ? `Esta dirección IP intentó acceder a una ruta no autorizada y quedó bloqueada automáticamente hasta el ${FECHA.format(hasta)} (hora de Colombia).`
    : 'Esta solicitud intentó acceder a una ruta no autorizada y fue rechazada.'
  const en = hasta
    ? `This IP address tried to reach an unauthorized path and has been automatically blocked until ${FECHA_EN.format(hasta)} (Colombia time).`
    : 'This request tried to reach an unauthorized path and was rejected.'

  const headers = new Headers({
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    'X-Robots-Tag': 'noindex, nofollow',
    'Referrer-Policy': 'no-referrer',
    'X-Frame-Options': 'DENY',
    'Content-Security-Policy':
      "default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
  })
  if (hasta) headers.set('Retry-After', String(Math.max(1, Math.ceil((hasta.getTime() - now.getTime()) / 1000))))

  if (!(opts.accept ?? '').includes('text/html')) {
    headers.set('Content-Type', 'text/plain; charset=utf-8')
    return new Response(`${titulo}\n\n${es}\n\n${en}\n`, { status: 403, headers })
  }

  // Sin colores escritos a mano: los del sistema (Canvas/CanvasText) siguen el
  // tema del visitante, y esta página no carga la hoja de estilos del sitio.
  const html = `<!DOCTYPE html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow"><title>${titulo} · codebymike.net</title>
<style>:root{color-scheme:light dark}body{margin:0;min-height:100vh;display:grid;place-items:center;font:16px/1.6 system-ui,sans-serif;background:Canvas;color:CanvasText}main{max-width:34rem;padding:2rem}h1{font-size:1.5rem;margin:0 0 1rem}p{margin:0 0 1rem}.en{opacity:.7;font-size:.9rem}small{opacity:.6}</style>
</head><body><main><h1>${titulo}</h1><p>${escapar(es)}</p><p class="en" lang="en">${escapar(en)}</p><small>codebymike.net · 403</small></main></body></html>`
  headers.set('Content-Type', 'text/html; charset=utf-8')
  return new Response(html, { status: 403, headers })
}
