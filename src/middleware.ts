import { defineMiddleware } from 'astro:middleware'
import { getSession } from 'auth-astro/server'
import { isAllowedLogin } from './lib/auth'
import {
  ACCESO_COOKIE,
  esRutaDeSustentacion,
  verificarAcceso,
} from './lib/sustentacion/acceso'
import { serverEnv } from './lib/env'
import { COTIZA_COOKIE, RUTA_ENTRADA as COTIZA_ENTRADA, esRutaDeCotiza } from './lib/cotiza/acceso'
import { accesoCotizaVigente } from './lib/cotiza/pin-db'
import { maybeChaos } from './lib/chaos'
import { clientIp, resolveDeviceSessionId } from './lib/device-info'
import { recordSession } from './lib/device-sessions'
import { observeRequest, recordEnforcementEvent } from './lib/security/sensor'
import { esIpPropia } from './lib/security/autoblock'
import { agenteDeUserAgent } from './lib/aeo/agentes'
import { contarSinEsperar, esRutaLlms } from './lib/aeo/conteo'
import { bloqueoVigente, unblockIp } from './lib/security/blocklist'
import { resolverAcceso, respuestaDeBloqueo } from './lib/security/bloqueo-politica'
import { bloquearPorAtaque } from './lib/security/bloqueo-ataque'
import { verificarBuscador } from './lib/security/buscadores'
import { cronSecretOk } from './lib/cron-auth'
import { enforceLimit } from './lib/security/ratelimit-durable'
import {
  isAsesorPath,
  isAuthPath,
  isCobroLinkPath,
  isPropuestaPath,
  isAcuerdoPath,
  isFramablePath,
  isPinPath,
  isTrainingAccessPath,
  isPortalAuthPath,
  isPresentSnapshotPath,
  isRateLimitablePath,
  withoutTrailingSlash,
} from './lib/security/paths'
import { presentBusOrigin } from './lib/present/store'
import { DEMO_COOKIE, isDemoAllowedMethod, isDemoBlockedPath, verifyDemoToken } from './lib/demo'
import { demoAvailable, runInDemoContext } from './db'
import { getPortalSession } from './lib/portal/session'
import { isPortalPath, isPortalPublicPath } from './lib/portal/paths'
import { PORTAL_DEMO_COOKIE, isPortalDemoAllowedMethod, verifyPortalDemoToken } from './lib/portal/demo'
import {
  PORTAL_RESPALDO_COOKIE,
  SESION_RESPALDO,
  rutaCubiertaPorRespaldo,
  runInRespaldoContext,
  verificarPaseRespaldo,
} from './lib/portal/respaldo'
import { delocalizePath, isLocalizedPrivateRequest, untranslatedLocalizedTarget } from './i18n/routing'
import { destinoCanonico } from './lib/canonical-host'
import { aplicarHeadersBase, aplicarHeadersPrivados, CSP_REPORTING, endurecerPrivada } from './lib/security/private-headers'
import { AUTH_COOKIES, borrarCookiesDeAuth, renovarCookieDeAuth } from './lib/auth-cookies'
import { entrarHacia, urlDeLogin } from './lib/destino-panel'

/**
 * ¿Trae este request una sesión admin válida? Lo pregunta el bloqueo por
 * ataque antes de bloquear una IP, para que nunca me bloquee a mí mismo desde
 * una red nueva. Solo se llama con un ataque o una IP bloqueada delante, y sin
 * la cookie de Auth.js ni siquiera se decodifica nada. El JWT va firmado, así
 * que un atacante no puede fabricarla.
 */
async function tieneSesionAdmin(request: Request): Promise<boolean> {
  const cookies = request.headers.get('cookie') ?? ''
  // Sin `=`: Auth.js parte las cookies grandes en `<nombre>.0`, `<nombre>.1`...
  if (!AUTH_COOKIES.some((n) => cookies.includes(n))) return false
  try {
    const session = await getSession(request)
    return isAllowedLogin((session?.user as { login?: string } | undefined)?.login)
  } catch {
    return false
  }
}

const demoDenied = (motivo: string) =>
  new Response(JSON.stringify({ error: motivo, demo: true }), {
    status: 403,
    headers: { 'Content-Type': 'application/json' },
  })

/**
 * Evalúa el pase de demo de un request sin sesión a /admin.
 *  · `false`    → no hay pase válido; sigue el camino normal (redirect a login).
 *  · `Response` → hay pase, pero este request no cabe en la demo (403).
 *  · `true`     → demo concedida.
 *
 * El pase solo abre la puerta; lo que impide tocar datos reales es que las
 * queries salen de otra base (ver src/db/index.ts). Si la demo no está
 * configurada, esta función siempre dice `false` y el panel se comporta igual
 * que antes de que existiera.
 */
function resolveDemoPass(
  context: { cookies: { get: (name: string) => { value: string } | undefined } },
  pathname: string,
  method: string
): Response | boolean {
  if (!demoAvailable) return false

  const token = context.cookies.get(DEMO_COOKIE)?.value
  if (!verifyDemoToken(import.meta.env.AUTH_SECRET, token)) return false

  if (!isDemoAllowedMethod(method)) {
    return demoDenied('la demo es de solo lectura: esta acción está deshabilitada')
  }
  if (isDemoBlockedPath(pathname)) {
    return demoDenied('esta sección no está disponible en la demo')
  }
  return true
}

/**
 * Igual que `resolveDemoPass`, pero para el pase de demo del PORTAL: cookie
 * distinta, allowlist de mutación distinta (ver lib/portal/demo.ts). Nunca se
 * consulta si ya hay una sesión real del portal - esta función solo se llama
 * cuando `getPortalSession` ya dijo que no hay ninguna.
 */
function resolvePortalDemoPass(
  context: { cookies: { get: (name: string) => { value: string } | undefined } },
  pathname: string,
  method: string
): Response | boolean {
  if (!demoAvailable) return false

  const token = context.cookies.get(PORTAL_DEMO_COOKIE)?.value
  if (!verifyPortalDemoToken(import.meta.env.AUTH_SECRET, token)) return false

  if (!isPortalDemoAllowedMethod(method, pathname)) {
    return demoDenied('la demo del portal es de solo lectura: esta acción está deshabilitada')
  }
  return true
}

export const onRequest = defineMiddleware(async (context, next) => {
  const { pathname } = context.url

  // Páginas prerenderizadas (/docs/*): Astro ejecuta este middleware durante el
  // build, donde no hay visitante. Todo lo de aquí abajo (clasificador, rate
  // limit, gates de sesión) trabajaría sobre un request inventado, y de hecho
  // leía `request.headers` que en prerender no existe. En producción estas
  // rutas son archivos que sirve el CDN y no pasan por aquí jamás, así que
  // saltarlas en el build es lo que hace coincidir el build con la realidad.
  // Sus cabeceras de seguridad las pone vercel.json, no este archivo.
  if (context.isPrerendered) return next()

  // i18n: cortar en seco un `/en/` delante de una ruta privada (admin, API,
  // portal, cobros, gates de login). Ninguna de esas rutas tiene traducción
  // - si se dejara pasar, cada guard de seguridad de abajo (que compara por
  // ruta literal) sería ciego al prefijo y quedaría sin vigilancia. Ver
  // docs/plan-i18n-en.md §3. Va antes que cualquier otra cosa, incluso el
  // chaos engineering: no hay escenario en el que esta combinación deba
  // ejecutar código alguno.
  if (isLocalizedPrivateRequest(pathname)) {
    return new Response('Not Found', { status: 404 })
  }

  // i18n: `/en/` sobre una página pública que aún no está traducida. El sitio
  // se traduce por fases, así que hay enlaces y URLs de sitemap publicados
  // apuntando a rutas /en/ inexistentes. Redirigir a la versión en español es
  // degradar el idioma; dejarlo pasar es un 404. Se usa 302 (no 308) porque
  // cuando esa página se traduzca, la URL /en/ sí debe empezar a servir.
  const untranslated = untranslatedLocalizedTarget(pathname)
  if (untranslated && (context.request.method === 'GET' || context.request.method === 'HEAD')) {
    return context.redirect(`${untranslated}${context.url.search}`, 302)
  }
  // A partir de aquí, todo guard que clasifique la ruta usa la versión SIN
  // prefijo de idioma y SIN barra final - nunca `pathname` crudo - para que
  // `/algo`, `/algo/` y `/en/algo` reciban idéntico trato de seguridad. La
  // barra importa tanto como el idioma: Astro sirve ambas formas, y cada guard
  // exacto de abajo (el deck privado, el escenario) solo reconocía una.
  const canonicalPath = withoutTrailingSlash(delocalizePath(pathname))

  // Dominio: el sitio vive en codebymike.net; sus duplicados alcanzables (el
  // `www` y el alias del proyecto en Vercel) mandan aquí con 308. Va antes de
  // los guardas para no gastar en un request que termina en redirect, y deja
  // fuera `/api/*` para no romper webhooks ni crons. Ver
  // src/lib/canonical-host.ts.
  const destino = destinoCanonico({
    host: context.request.headers.get('host'),
    method: context.request.method,
    pathname,
    search: context.url.search,
  })
  if (destino) return context.redirect(destino, 308)

  // LAB · chaos engineering: fallos inyectados por flags con TTL (máx 15 min).
  // Fail-open y con /admin, /api/admin y /api/auth excluidos por código:
  // sin flags activos este camino cuesta una lectura cacheada cada ~5s.
  const chaosResponse = await maybeChaos(canonicalPath)
  if (chaosResponse) return chaosResponse

  // Sensor de seguridad (micro-SIEM): clasifica y registra requests hostiles
  // según el clasificador de firmas; quien bloquea es el paso 1) de abajo
  // con la clasificación que devuelve. Síncrono y no-op para
  // el 99% del tráfico (regex/lookup en memoria); la escritura es fire-and-forget.
  // Ver docs/plan-security-observability.md.
  const method = context.request.method
  const query = context.url.search.replace(/^\?/, '')
  const reqHeaders = context.request.headers

  const threat = observeRequest({ method, path: pathname, query, headers: reqHeaders })
  // Hay reglas que solo observan (un `.php` cualquiera, una búsqueda con comillas):
  // se registran, pero el request sigue su curso como el de cualquier visitante.
  const ataque = threat?.bloquea ? threat : null

  // AEO: contar qué agentes de IA leen el sitio. Mismo patrón que el sensor:
  // una regex en memoria para el resto del tráfico y la escritura sin esperar.
  // Solo lecturas de contenido: /api no es algo que un asistente vaya a citar.
  if ((method === 'GET' || method === 'HEAD') && !canonicalPath.startsWith('/api')) {
    const agente = agenteDeUserAgent(reqHeaders.get('user-agent'))
    if (agente) contarSinEsperar({ tipo: 'bot', fuente: agente.id, llms: esRutaLlms(canonicalPath) })
  }

  // Enforcement de seguridad (FASE 1). Todo el bloque es fail-open: cualquier
  // fallo deja pasar el request (nunca tumbamos el sitio por el enforcement).
  const ip = clientIp(reqHeaders)

  // 1) Bloqueo inmediato por ataque + blocklist (RF-614). Un request que el
  //    clasificador marca, o que llega desde una IP bloqueada, pasa por
  //    `resolverAcceso`: la primera ruta de ataque bloquea la IP 24 h, una
  //    segunda ruta distinta la bloquea 7 días, y el atacante ve una página que
  //    se lo dice desde el primer intento. Lo que puede ser yo (sesión admin,
  //    IPs desde las que usé el panel en 30 días, tareas con CRON_SECRET), mi
  //    propio sitio u otra web (Sec-Fetch-Site), o un buscador verificado por
  //    DNS, no se bloquea nunca. Todo es fail-open salvo la protección de mis
  //    IPs, que falla hacia "es mía" (ver autoblock.ts).
  //    Para el 99 % del tráfico el coste es la lectura cacheada de la blocklist.
  const vigente = await bloqueoVigente(ip)
  if (ataque || vigente) {
    const acceso = await resolverAcceso({
      ip,
      canonicalPath,
      amenaza: !!ataque,
      vigente,
      headers: reqHeaders,
      maquinaAutenticada: () => cronSecretOk(reqHeaders.get('authorization')),
      sesionAdmin: () => tieneSesionAdmin(context.request),
      ipPropia: () => esIpPropia(ip!),
      buscador: () => verificarBuscador(ip!),
      bloquear: async () =>
        (await bloquearPorAtaque({ ip: ip!, ruta: pathname, ruleId: ataque!.ruleId }))?.hasta ?? null,
    })

    if (acceso.accion === 'pasar' && acceso.desbloquear && ip) {
      // Soy yo detrás de una IP bloqueada (sesión o IP propia): se levanta el
      // bloqueo en vez de esperar a que venza.
      await unblockIp(ip).catch(() => {})
    }
    if (acceso.accion === 'bloqueada' || acceso.accion === 'rechazar') {
      // El ataque ya quedó registrado por el sensor con su categoría; el
      // evento sintético solo se anota para lo que NO es ataque (una IP
      // bloqueada que sigue navegando), para no contar dos veces lo mismo.
      if (!threat) {
        recordEnforcementEvent({
          category: 'blocklist',
          severity: 'high',
          ruleId: 'blocklist.hit',
          action: 'blocked',
          statusCode: 403,
          method,
          path: pathname,
          query,
          headers: reqHeaders,
        })
      }
      return respuestaDeBloqueo({
        hasta: acceso.accion === 'bloqueada' ? acceso.hasta : null,
        accept: reqHeaders.get('accept'),
      })
    }
  }

  // 2) Rate limit de dos capas (memoria → durable). Solo consulta Turso cuando
  //    el contador local entra en la zona de peligro (deferUntil).
  if (ip) {
    // Credenciales del portal: límite propio, más estrecho que el de /api/auth.
    // Allí el JWT y WebAuthn hacen varios roundtrips por login legítimo; aquí un
    // login es UN POST. 10/min por IP no lo roza ni un cliente torpe, y le quita
    // el oxígeno a un ataque de diccionario antes de que llegue a scrypt.
    if (isPortalAuthPath(canonicalPath) && method === 'POST') {
      const r = await enforceLimit(`portal-auth:${ip}`, { limit: 10, windowMs: 60_000, deferUntil: 0.5 })
      if (!r.allowed) {
        recordEnforcementEvent({
          category: 'auth_probing',
          severity: 'high',
          ruleId: 'ratelimit.portal_auth',
          action: 'rate_limited',
          statusCode: 429,
          method,
          path: pathname,
          query,
          headers: reqHeaders,
        })
        return new Response(JSON.stringify({ error: 'Demasiados intentos. Espera un minuto.' }), {
          status: 429,
          headers: { 'Content-Type': 'application/json', 'Retry-After': '60' },
        })
      }
    }

    // Endpoints de autenticación: objetivo típico de fuerza bruta. Un humano
    // legítimo nunca hace 30 requests/min aquí → excederlo es sondeo.
    if (isAuthPath(canonicalPath)) {
      const r = await enforceLimit(`auth:${ip}`, { limit: 30, windowMs: 60_000, deferUntil: 0.5 })
      if (!r.allowed) {
        recordEnforcementEvent({
          category: 'auth_probing',
          severity: 'high',
          ruleId: 'ratelimit.auth',
          action: 'rate_limited',
          statusCode: 429,
          method,
          path: pathname,
          query,
          headers: reqHeaders,
        })
        return new Response(JSON.stringify({ error: 'demasiados intentos, espera un minuto' }), {
          status: 429,
          headers: { 'Content-Type': 'application/json', 'Retry-After': '60' },
        })
      }
    }

    // Links de cobro: el código corto es su única protección. Un cliente abre
    // su link un par de veces; 30/min solo lo roza quien está probando códigos.
    if (isCobroLinkPath(canonicalPath)) {
      const r = await enforceLimit(`cobro-link:${ip}`, { limit: 30, windowMs: 60_000, deferUntil: 0.5 })
      if (!r.allowed) {
        recordEnforcementEvent({
          category: 'enumeration',
          severity: 'high',
          ruleId: 'ratelimit.cobro_link',
          action: 'rate_limited',
          statusCode: 429,
          method,
          path: pathname,
          query,
          headers: reqHeaders,
        })
        return new Response(JSON.stringify({ error: 'demasiadas solicitudes, espera un minuto' }), {
          status: 429,
          headers: { 'Content-Type': 'application/json', 'Retry-After': '60' },
        })
      }
    }

    // Enlace de propuestas de Plano: el cliente mueve perillas (cada una es una
    // simulación en el servidor) y acepta una vez. 60/min deja jugar con las
    // perillas sin prisa y frena un bucle.
    if (isPropuestaPath(canonicalPath)) {
      const r = await enforceLimit(`propuesta:${ip}`, { limit: 60, windowMs: 60_000, deferUntil: 0.5 })
      if (!r.allowed) {
        recordEnforcementEvent({
          category: 'enumeration',
          severity: 'medium',
          ruleId: 'ratelimit.propuesta',
          action: 'rate_limited',
          statusCode: 429,
          method,
          path: pathname,
          query,
          headers: reqHeaders,
        })
        return new Response(JSON.stringify({ error: 'demasiadas solicitudes, espera un minuto' }), {
          status: 429,
          headers: { 'Content-Type': 'application/json', 'Retry-After': '60' },
        })
      }
    }

    // Enlace del cliente de Cotiza: lo abre una persona, acepta una vez y
    // decide unos pocos adicionales. 60/min no lo roza nadie de buena fe.
    if (isAcuerdoPath(canonicalPath)) {
      const r = await enforceLimit(`acuerdo:${ip}`, { limit: 60, windowMs: 60_000, deferUntil: 0.5 })
      if (!r.allowed) {
        recordEnforcementEvent({
          category: 'enumeration',
          severity: 'medium',
          ruleId: 'ratelimit.acuerdo',
          action: 'rate_limited',
          statusCode: 429,
          method,
          path: pathname,
          query,
          headers: reqHeaders,
        })
        return new Response(JSON.stringify({ error: 'demasiadas solicitudes, espera un minuto' }), {
          status: 429,
          headers: { 'Content-Type': 'application/json', 'Retry-After': '60' },
        })
      }
    }

    // Canje del código de grupo del banco de capacitación. Más estrecho que el
    // de cobros porque nadie canjea dos veces: quien acaba de salir de la
    // capacitación teclea su código una vez y ya. Diez intentos por minuto
    // dejan espacio a los dedos torpes y ninguno a un barrido.
    if (isTrainingAccessPath(canonicalPath)) {
      const r = await enforceLimit(`capacitacion-acceso:${ip}`, { limit: 10, windowMs: 60_000, deferUntil: 0.5 })
      if (!r.allowed) {
        recordEnforcementEvent({
          category: 'enumeration',
          severity: 'high',
          ruleId: 'ratelimit.capacitacion_acceso',
          action: 'rate_limited',
          statusCode: 429,
          method,
          path: pathname,
          query,
          headers: reqHeaders,
        })
        return new Response(JSON.stringify({ error: 'demasiados intentos, espera un minuto' }), {
          status: 429,
          headers: { 'Content-Type': 'application/json', 'Retry-After': '60' },
        })
      }
    }

    // Asesor con IA: cada POST es una llamada pagada a la API. El GET (¿está
    // disponible?) no gasta y no cuenta.
    if (isAsesorPath(canonicalPath) && method === 'POST') {
      const r = await enforceLimit(`asesor:${ip}`, { limit: 40, windowMs: 600_000, deferUntil: 0.5 })
      if (!r.allowed) {
        recordEnforcementEvent({
          category: 'api_abuse',
          severity: 'medium',
          ruleId: 'ratelimit.asesor',
          action: 'rate_limited',
          statusCode: 429,
          method,
          path: pathname,
          query,
          headers: reqHeaders,
        })
        return new Response(JSON.stringify({ error: 'limite_ip' }), {
          status: 429,
          headers: { 'Content-Type': 'application/json', 'Retry-After': '600' },
        })
      }
    }

    // Vista del público de una presentación (`/{pin}`). El PIN son cuatro
    // caracteres: es el mismo problema que los links de cobro, con un límite
    // más holgado por una razón muy concreta - un salón entero comparte la IP
    // del wifi, y treinta personas escaneando el QR a la vez son treinta
    // peticiones en diez segundos. 90/min deja pasar esa ráfaga y sigue
    // convirtiendo un barrido del espacio de PINs en algo de días, sobre PINs
    // que solo viven seis horas.
    if (isPinPath(canonicalPath)) {
      const r = await enforceLimit(`present-pin:${ip}`, { limit: 90, windowMs: 60_000, deferUntil: 0.5 })
      if (!r.allowed) {
        recordEnforcementEvent({
          category: 'enumeration',
          severity: 'medium',
          ruleId: 'ratelimit.present_pin',
          action: 'rate_limited',
          statusCode: 429,
          method,
          path: pathname,
          query,
          headers: reqHeaders,
        })
        return new Response('Demasiadas solicitudes. Espera un minuto.', {
          status: 429,
          headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Retry-After': '60' },
        })
      }
    }

    // Snapshot de sesión: lo consulta cada dispositivo del salón al conectar,
    // cada 10 s como resincronización y (si el bus de Upstash no engancha) en
    // bucle corto. Con toda la sala tras el mismo NAT eso supera de largo el
    // paraguas global, así que tiene su propio límite y queda FUERA del
    // paraguas: el fallo aquí no es un scraper suelto, es la presentación
    // congelándose para media sala.
    if (isPresentSnapshotPath(canonicalPath)) {
      const r = await enforceLimit(`present-snap:${ip}`, { limit: 2_000, windowMs: 60_000, deferUntil: 0.9 })
      if (!r.allowed) {
        return new Response(JSON.stringify({ error: 'demasiadas solicitudes' }), {
          status: 429,
          headers: { 'Content-Type': 'application/json', 'Retry-After': '10' },
        })
      }
    }

    // Paraguas global anti-scraping agresivo. Límite generoso para no rozar a
    // usuarios reales; solo cuenta rutas dinámicas (no assets estáticos).
    if (isRateLimitablePath(canonicalPath) && !isPresentSnapshotPath(canonicalPath)) {
      const r = await enforceLimit(`ip:${ip}`, { limit: 600, windowMs: 60_000, deferUntil: 0.8 })
      if (!r.allowed) {
        recordEnforcementEvent({
          category: 'api_abuse',
          severity: 'medium',
          ruleId: 'ratelimit.global',
          action: 'rate_limited',
          statusCode: 429,
          method,
          path: pathname,
          query,
          headers: reqHeaders,
        })
        return new Response(JSON.stringify({ error: 'demasiadas solicitudes' }), {
          status: 429,
          headers: { 'Content-Type': 'application/json', 'Retry-After': '60' },
        })
      }
    }
  }

  // `/cobrar` vive en la raíz (se teclea desde el celular en la calle) pero es
  // panel: misma sesión, mismo trato que /admin. La ruta pública que genera es
  // /c/[code], que no cae aquí. Ver docs/plan-cobrar.md.
  // `/remote/<sessionId>` es el control remoto de una presentación: vive fuera
  // de /admin porque se abre escaneando un QR desde el celular, pero es panel a
  // todos los efectos - desde ahí se mueve lo que ve el público. Va al mismo
  // matcher que /cobrar y por la misma razón: la ruta está en la raíz por
  // comodidad de uso, no porque sea pública.
  //
  // `/remote` A SECAS es OTRA COSA y es pública: el mando de `/final.html`
  // (`docs/plan-control-final.md`), que no tiene sesión ni PIN porque lo único
  // que puede hacer quien lo encuentre es pasar una diapositiva de algo que ya
  // está proyectado en la pared. La comparación de abajo es por prefijo CON
  // barra: cualquier `/remote/<algo>` sigue exigiendo sesión, y `/remote/` con
  // barra final (que Astro sirve igual que `/remote`) llega aquí ya como
  // `/remote`, porque la ruta canónica no lleva barra final. Si cayera del lado
  // del gate, el mando rebotaría a /login con la sala mirando.
  const isAdmin =
    canonicalPath.startsWith('/admin') ||
    canonicalPath.startsWith('/api/admin') ||
    canonicalPath === '/cobrar' ||
    canonicalPath.startsWith('/cobrar/') ||
    canonicalPath.startsWith('/remote/')

  // El deck de sustentación tiene URL bajo /docs (la sección es pública) pero no
  // es público: solo lo ve la sesión del administrador. Se trata como ruta
  // privada tanto para el gate de sesión como para los headers de respuesta -
  // en particular para que NO herede el `Cache-Control` público de más abajo,
  // que haría que la CDN cachee el HTML y lo sirva a cualquiera.
  const isPrivateDeck = canonicalPath === '/docs/presentacion'

  // El ESCENARIO de la sustentación (solo `/sustentacion` exacto). Es privado
  // para los HEADERS (noindex, sin caché de CDN) pero NO pasa por el gate de
  // login, y esa distinción es deliberada: su puerta la decide la propia
  // página, que acepta DOS llaves, la sesión de admin o el PIN de presentador
  // (ver `lib/sustentacion/pase.ts`). Un redirect a /login aquí volvería a
  // meter GitHub OAuth como dependencia obligatoria para proyectar, que es
  // justo lo que la segunda llave existe para evitar: sin ninguna de las dos,
  // la página se muestra igual y se presenta con el teclado, solo que sin
  // publicar el beat a los seguidores.
  //
  // Las otras dos rutas de /sustentacion son públicas y tienen que seguir
  // siéndolo, así que la comparación es exacta y nunca por prefijo:
  //  · /sustentacion/seguir/<pin>  lo abre el público con el PIN corto.
  //  · /sustentacion/control       lo abro yo en el celular con el PIN largo.
  const isEscenario = canonicalPath === '/sustentacion'

  // Portal de clientes: privado como /admin a efectos de headers (noindex, sin
  // caché en la CDN), pero con una auth completamente distinta - ni comparte
  // cookie con el admin ni pasa por Auth.js. Ver docs/plan-portal-clientes.md.
  const isPortal = isPortalPath(canonicalPath)

  // La entrada con PIN de Cotiza (`/cotiza`, `/cotiza/entrar`, `/api/cotiza/*`)
  // y el enlace del cliente (`/acuerdo/<token>`) son públicos para el gate (son
  // puertas en sí mismas) pero privados para los headers: noindex y fuera de la
  // caché de la CDN, que serviría a cualquiera una propuesta con precios.
  const isCotizaPuerta =
    canonicalPath === '/cotiza' ||
    canonicalPath.startsWith('/cotiza/') ||
    canonicalPath.startsWith('/api/cotiza/') ||
    isAcuerdoPath(canonicalPath)
  const isPrivate = isAdmin || isPrivateDeck || isPortal || isEscenario || isCotizaPuerta
  // Toda salida temprana de una ruta privada (redirect al login, 401, 403,
  // 503) pasa por aquí: sin esto salían sin los headers endurecidos, que solo
  // se ponían al final del middleware.
  const privada = (r: Response) => endurecerPrivada(r, { framable: isFramablePath(canonicalPath) })

  let portalDemoMode = false
  let portalRespaldoMode = false

  if (isPortal && !isPortalPublicPath(pathname)) {
    // Sesión real PRIMERO, siempre contra la base real. Un pase de demo nunca
    // debe poder pisar ni disfrazarse de sesión legítima.
    //
    // El try/catch NO es cosmético: con la cuota de Turso agotada, esta consulta
    // LANZA en vez de devolver null, y sin capturarla el portal entero daría 500
    // antes de llegar al modo respaldo de más abajo. "No hay sesión" y "no se
    // puede saber si la hay" son cosas distintas, y solo la segunda justifica
    // servir el snapshot.
    let portalSession = null
    try {
      portalSession = await getPortalSession(context)
    } catch {
      // Base inalcanzable. Se decide abajo.
    }

    if (!portalSession) {
      const demo = resolvePortalDemoPass(context, pathname, method)
      if (demo instanceof Response) return privada(demo)
      if (demo) {
        // La sesión de demo (creada en /api/portal/demo) vive en la base de
        // demo: hay que re-resolverla DENTRO de ese contexto para encontrarla.
        // La de demo comparte cuota con la principal (es por organización), así
        // que cuando una cae, la otra también.
        try {
          portalSession = await runInDemoContext(() => getPortalSession(context))
          portalDemoMode = true
        } catch {
          // Igual que arriba: cae al respaldo.
        }
      }
    }

    // Último recurso: el snapshot versionado. Solo para PÁGINAS y solo en GET
    // (no hay nada que escribir contra un JSON), solo en las rutas que el
    // snapshot sabe servir, y solo con un pase firmado que únicamente emite
    // /api/portal/demo cuando ya comprobó que la base no responde.
    if (
      !portalSession &&
      method === 'GET' &&
      !pathname.startsWith('/api/') &&
      rutaCubiertaPorRespaldo(canonicalPath) &&
      verificarPaseRespaldo(context.cookies.get(PORTAL_RESPALDO_COOKIE)?.value, serverEnv('AUTH_SECRET'))
    ) {
      portalSession = SESION_RESPALDO as unknown as typeof portalSession
      portalRespaldoMode = true
    }

    if (!portalSession) {
      // Las APIs reciben 401 (su cliente es fetch, no un navegador); las páginas
      // van al login conservando el destino para volver tras autenticarse.
      if (pathname.startsWith('/api/')) {
        return privada(
          new Response(JSON.stringify({ error: 'sesión requerida' }), {
            status: 401,
            headers: { 'Content-Type': 'application/json' },
          })
        )
      }
      const next = encodeURIComponent(pathname + context.url.search)
      return privada(context.redirect(`/portal/login?next=${next}`))
    }

    // "Ver como cliente" (ver /admin/clients): solo lectura, sin excepciones -
    // ni siquiera el pago simulado que sí se permite en la demo pública. Aquí
    // los datos SON reales; simular un pago o mandar un mensaje "de parte del
    // cliente" sería confuso o dañino de verdad, no una demostración inocua.
    // Se corta ANTES de tocar el endpoint: es la misma razón que el guard de
    // demo, aplicada a datos que si se rompen, se rompen para siempre.
    //
    // La ÚNICA excepción es salir (POST /api/portal/logout): bloquearlo dejaría
    // al admin atrapado en la vista de cliente sin más salida que borrar la
    // cookie a mano. Salir no es una escritura sobre los datos del cliente -
    // solo revoca la propia fila de sesión.
    if (portalSession.impersonatedBy && method !== 'GET' && method !== 'HEAD' && pathname !== '/api/portal/logout') {
      return privada(
        new Response(
          JSON.stringify({ error: 'estás viendo este portal como el cliente: solo lectura' }),
          { status: 403, headers: { 'Content-Type': 'application/json' } }
        )
      )
    }

    // Las páginas la leen de locals; el middleware ya pagó la consulta.
    context.locals.portal = portalSession
    context.locals.portalDemo = portalDemoMode
    context.locals.portalRespaldo = portalRespaldoMode
  }

  // El simulador de pago vive en /api/payments/*, FUERA del namespace del
  // portal (isPortalPath no lo cubre): es infraestructura compartida con /pay.
  // Aun así, es la única mutación que la demo del portal permite (ver
  // lib/portal/demo.ts), así que un visitante de la demo que llega aquí para
  // completar su pago de prueba necesita que ESTA petición también corra en
  // contexto de demo - si no, buscaría el pago que acaba de crear en la base
  // real (vacía para él) y fallaría con "pago no encontrado".
  //
  // Nunca pisa una sesión real: si ya hay sesión de portal o de admin, esta
  // ruta resuelve su propia autorización (ver mock/pay.ts) contra la base que
  // le corresponda, sin pasar por aquí.
  // Con la ruta CANÓNICA, como todos los guardas: con `pathname` crudo, un
  // POST a `/api/payments/mock/pay/` (barra final, que Astro sirve igual)
  // pasaba de largo y la impersonación llegaba a la pasarela simulada.
  if (!portalDemoMode && canonicalPath === '/api/payments/mock/pay' && method === 'POST') {
    const realPortalSession = await getPortalSession(context)

    // "Ver como cliente" jamás debe alcanzar la pasarela, ni siquiera la
    // simulada: el guard de más arriba solo cubre /api/portal/*, y esta ruta
    // vive fuera de ese prefijo. Sin este corte, un admin impersonando
    // colaría el único mutador que el resto del código sí bloquea.
    if (realPortalSession?.impersonatedBy) {
      return new Response(
        JSON.stringify({ error: 'estás viendo este portal como el cliente: solo lectura' }),
        { status: 403, headers: { 'Content-Type': 'application/json' } }
      )
    }

    if (!realPortalSession) {
      const demo = resolvePortalDemoPass(context, pathname, method)
      if (demo === true) portalDemoMode = true
      // Un Response (403) aquí no se corta en seco: mock/pay.ts tiene su
      // propia autorización (admin, o PAYMENTS_MOCK_ENABLED) y puede aceptar
      // el request por una vía que no pasa por la demo del portal.
    }
  }

  let demoMode = false

  // Gate del admin. La condición NO es `isPrivate`: el portal también es
  // privado, pero su auth ya se resolvió arriba y no debe pasar por Auth.js ni
  // por la allowlist de GitHub - un cliente no tiene ni puede tener login de
  // GitHub autorizado, así que este bloque lo expulsaría.
  // Puerta por contraseña de la sustentación. Se comprueba ANTES del gate de
  // Auth.js y solo abre las tres rutas de `esRutaDeSustentacion`: el escenario,
  // el panel donde se leen los PINes, y el alta de sesión que ese panel llama.
  // Todo lo demás de /admin sigue exigiendo GitHub y allowlist.
  //
  // Existe porque abrir la sesión de sustentación es lo único de la cadena que
  // no puede autorizarse con los PINes (es lo que los acuña), y eso dejaba el
  // día de la charla colgando de que GitHub responda. Ver lib/sustentacion/acceso.ts.
  const accesoPorContrasena =
    esRutaDeSustentacion(canonicalPath) &&
    verificarAcceso(
      context.cookies.get(ACCESO_COOKIE)?.value,
      serverEnv('PRESENT_SECRET') || serverEnv('AUTH_SECRET')
    )

  // Al login, recordando a dónde iba: quien toca un aviso de ntfy sin sesión
  // tiene que caer en la sección del aviso y no en el inicio del panel. Pasa
  // por /entrar, salvo el deck y la sustentación, que vuelven a sí mismos.
  //
  // Que la sustentación vuelva a sí misma es lo que hace que /login pueda
  // ofrecer allí su clave: la página mira el `callbackUrl` para decidir si esa
  // tercera puerta tiene sentido, y sin el destino real no podría. Las rutas de
  // /api no llevan destino porque a esas llega un `fetch`, que no tiene adónde
  // volver.
  const alLogin = () => {
    const esApi = pathname.startsWith('/api/')
    const vuelveASiMisma = isPrivateDeck || (esRutaDeSustentacion(canonicalPath) && !esApi)
    const callbackUrl = vuelveASiMisma
      ? canonicalPath
      : entrarHacia(method === 'GET' && !esApi ? `${canonicalPath}${context.url.search}` : null)
    return privada(context.redirect(urlDeLogin(callbackUrl)))
  }

  if ((isAdmin || isPrivateDeck) && !accesoPorContrasena) {
    const session = await getSession(context.request)

    // Cotiza con PIN (RF-220). Solo se mira si no hay sesión: con la sesión
    // admin abierta se entra directo y con el panel completo. La cookie solo
    // vale en las rutas de `esRutaDeCotiza`; en cualquier otra de /admin ni se
    // consulta, así que ahí este navegador es uno sin sesión y va a /login.
    // `accesoCotizaVigente` falla cerrada: si la base no responde, no abre.
    const cotizaPorPin =
      !session &&
      esRutaDeCotiza(canonicalPath) &&
      (await accesoCotizaVigente(context.cookies.get(COTIZA_COOKIE)?.value, serverEnv('AUTH_SECRET')))

    if (cotizaPorPin) {
      context.locals.cotizaPin = true
    } else if (!session) {
      // Sin sesión, el pase de demo es la única alternativa: datos ficticios y
      // solo lectura. Nunca aplica al deck privado ni si ya hay sesión real.
      const demo = isAdmin ? resolveDemoPass(context, pathname, method) : false
      if (demo instanceof Response) return privada(demo)
      if (!demo) {
        // Cotiza tiene su propia puerta (PIN o GitHub). Sus APIs reciben un 401
        // y no un redirect: las llama un `fetch`, que no tiene adónde volver.
        if (esRutaDeCotiza(canonicalPath)) {
          if (pathname.startsWith('/api/')) {
            return privada(
              new Response(JSON.stringify({ error: 'sesión vencida, vuelve a entrar' }), {
                status: 401,
                headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
              })
            )
          }
          // El aviso de un encargo trae aquí con el encargo a cuestas.
          const next = canonicalPath === '/admin/cotiza' ? '' : `?next=${encodeURIComponent(canonicalPath)}`
          return privada(context.redirect(`${COTIZA_ENTRADA}${next}`))
        }
        return alLogin()
      }
      demoMode = true
      context.locals.demo = true
    } else {
      // Defensa en profundidad: revalida la allowlist en cada request.
      const login = (session?.user as { login?: string } | undefined)?.login
      if (!isAllowedLogin(login)) {
        return privada(new Response('Forbidden', { status: 403 }))
      }

      // Registro de dispositivo: identidad = `sid` del JWT si existe (sesiones
      // nuevas), o cookie `device_id` como respaldo (sesiones previas). Si la
      // sesión fue revocada desde el panel, se borra el JWT y se fuerza re-login.
      const sid = (session as { sid?: string } | undefined)?.sid
      const sessionId = resolveDeviceSessionId(sid, context.cookies)
      try {
        const { revoked } = await recordSession({
          id: sessionId,
          login,
          userAgent: context.request.headers.get('user-agent'),
          ip: clientIp(context.request.headers),
        })
        if (revoked) {
          borrarCookiesDeAuth(context.cookies)
          // Directo al login y no a /entrar: esa página solo mira si el JWT se
          // puede leer, así que una cookie que sobreviviera al borrado la
          // mandaba de vuelta al panel y el rebote no terminaba nunca.
          return alLogin()
        }
        await renovarCookieDeAuth(context.request, context.cookies, serverEnv('AUTH_SECRET'))
      } catch {
        // FAIL-CLOSED, a diferencia del resto de la seguridad del repo. Esto no
        // es observabilidad, es autorización: si la base no responde, no hay
        // forma de saber si esta sesión fue revocada, y dejarla pasar
        // convertía cada caída de Turso (o una cuota agotada a propósito) en
        // una amnistía para las cookies robadas. Tampoco cuesta nada: el panel
        // no funciona sin Turso, así que quien pasara vería errores igual.
        //
        // Única excepción, las rutas de la sustentación: son las únicas del
        // panel que no tocan Turso (viven en Redis) y existen precisamente para
        // funcionar con la base caída el día de la charla.
        if (!esRutaDeSustentacion(canonicalPath)) {
          const esApi = pathname.startsWith('/api/')
          return privada(new Response(
            esApi
              ? JSON.stringify({ error: 'no se puede verificar la sesión ahora; intenta en un minuto' })
              : 'El panel no puede verificar tu sesión ahora mismo porque la base de datos no responde. Intenta de nuevo en un minuto.',
            {
              status: 503,
              headers: {
                'Content-Type': esApi ? 'application/json' : 'text/plain; charset=utf-8',
                'Retry-After': '60',
                'Cache-Control': 'no-store',
              },
            }
          ))
        }
      }

      // Nota: WebAuthn (llave de seguridad) es una puerta de entrada ALTERNATIVA
      // a GitHub (ver /login y auth.config.ts), no un segundo factor obligatorio
      // encima de GitHub - quien ya entró por cualquiera de las dos no vuelve a
      // pasar por la otra.
    }
  }

  // En demo (admin o portal), TODA lectura sale de la base ficticia: el
  // contexto se propaga por async/await hasta cualquier query que dispare el
  // render de la página o del endpoint.
  // El contexto de respaldo envuelve al de demo, no al revés: si el portal se
  // está sirviendo del snapshot, ninguna consulta debe salir hacia ninguna base.
  const correr = () =>
    demoMode || portalDemoMode ? runInDemoContext(() => next()) : next()
  const res = portalRespaldoMode ? await runInRespaldoContext(correr) : await correr()
  const resHeaders = new Headers(res.headers)

  // El micrófono solo se abre en las páginas de Cotiza, para el dictado por voz
  // de sus campos (src/lib/cotiza/dictado.ts). El resto del sitio lo sigue
  // bloqueando: abrirlo en todo el sitio sería permiso de sobra para nada.
  aplicarHeadersBase(resHeaders, {
    microfono: esRutaDeCotiza(canonicalPath) && !canonicalPath.startsWith('/api/'),
  })

  // Vistas de proyección. Dos excepciones a la CSP base, ambas necesarias:
  //
  //  · `connect-src` abre el origen del bus de Upstash, porque el público se
  //    suscribe DIRECTAMENTE allí (es lo que evita sostener una conexión por
  //    espectador en una función). Con `connect-src 'self'` a secas, el
  //    EventSource se bloquearía y todo el salón caería al modo polling.
  //  · `/decks/*` sirve el HTML que enmarcan las tres vistas: no puede heredar
  //    `frame-ancestors 'none'` o el iframe quedaría en blanco. Su respuesta
  //    trae su propia CSP (`frame-ancestors 'self'`) y aquí solo hay que no
  //    pisarla.
  const isDeckFile = canonicalPath.startsWith('/decks/')
  const isPresentView =
    canonicalPath.startsWith('/present/') ||
    canonicalPath.startsWith('/remote/') ||
    isPinPath(canonicalPath) ||
    // La vista de seguidor de la sustentación se suscribe al MISMO bus por la
    // misma razón (una función de Vercel por espectador no es sostenible), así
    // que necesita idéntica apertura de connect-src. Sin esto el EventSource se
    // bloquea y todos los seguidores caen al rescate por polling, con el único
    // rastro de un aviso en la consola de cada celular.
    canonicalPath.startsWith('/sustentacion/seguir/') ||
    // `/presentacion` dejó de ser UNA pantalla para ser la vista que abre la
    // sala entera en sus propios equipos, así que se suscribe al mismo bus por
    // la misma razón de siempre. Sin esta línea la CSP bloquea su EventSource
    // y los treinta teléfonos caen al sondeo de rescate a la vez, contra el
    // paraguas de 600 peticiones por minuto y por IP que comparten en el WiFi
    // del salón. El único rastro sería un aviso en la consola de cada uno.
    //
    // Es la ruta EXACTA: `/present-admin` no cae aquí (ni falta, conduce sin
    // suscribirse) y `/presentacion/control` es la redirección 308 al mando.
    canonicalPath === '/presentacion'
  const busOrigin = isPresentView ? presentBusOrigin() : null
  const connectSrc = busOrigin ? `connect-src 'self' ${busOrigin};` : "connect-src 'self';"

  if (isDeckFile) {
    return new Response(res.body, { status: res.status, headers: resHeaders })
  }

  if (isPrivate) {
    // La sustentación proyecta el portal dentro de un iframe servido por este
    // mismo origen. Solo esas rutas se relajan: /admin sigue con 'none'.
    aplicarHeadersPrivados(resHeaders, { framable: isFramablePath(canonicalPath), connectSrc })
    return new Response(res.body, { status: res.status, headers: resHeaders })
  }

  // Páginas públicas: headers de seguridad base + caché en el edge de Vercel.
  // s-maxage solo aplica a la CDN (no al navegador); SWR sirve la copia vieja
  // mientras revalida, así el contenido editado en /admin tarda ≤5 min en verse.
  //
  // /status y /engineering son framable: la sustentación las enmarca en vivo
  // igual que hace con /portal (ver isFramablePath). El resto del sitio
  // público sigue en 'none'.
  const publicFramable = isFramablePath(canonicalPath)
  resHeaders.set('X-Content-Type-Options', 'nosniff')
  resHeaders.set('Referrer-Policy', 'strict-origin-when-cross-origin')
  resHeaders.set(
    'Content-Security-Policy',
    "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; font-src 'self' data:; " +
      connectSrc +
      ` frame-ancestors ${publicFramable ? "'self'" : "'none'"}; base-uri 'self'; form-action 'self';` +
      CSP_REPORTING
  )

  const isPublicPage = !pathname.startsWith('/api') && context.request.method === 'GET'
  // No basta con "solo si nadie puso Cache-Control": el runtime de Vercel ya
  // emite `public, max-age=0, must-revalidate` en toda respuesta SSR, así que
  // esa condición nunca se cumplía y ninguna página pública llegaba a
  // cachearse en el edge (x-vercel-cache: MISS permanente). Lo que sí hay que
  // respetar es la opción explícita de NO cachear (`no-store`/`private`), que
  // es como las rutas con datos personales se protegen del CDN compartido.
  //
  // Para comprobarlo desde fuera hay que pedir con GET: `curl -I` manda HEAD,
  // que no entra en `isPublicPage`, y da MISS aunque el cache funcione. Con GET
  // la portada da HIT y trae `CDN-Cache-Control` (verificado el 20 oct 2026).
  const prevCache = resHeaders.get('Cache-Control') ?? ''
  const optedOut = /no-store|private/i.test(prevCache)
  if (isPublicPage && res.status === 200 && !optedOut) {
    const politica = 'public, s-maxage=300, stale-while-revalidate=86400'
    resHeaders.set('Cache-Control', politica)
    // `CDN-Cache-Control` va DUPLICADO a propósito, y es además la única sonda
    // que tenemos sobre este código en producción. El borde de Vercel elimina
    // `s-maxage` y `stale-while-revalidate` del `Cache-Control` antes de
    // entregar la respuesta al navegador, así que desde fuera la cabecera se ve
    // idéntica esté funcionando o no: `public, max-age=0, must-revalidate`. El
    // único indicador real es `x-vercel-cache`. `CDN-Cache-Control` sí llega al
    // navegador sin tocar, así que si una respuesta GET pública no lo trae, lo
    // que corre en producción no es este archivo.
    resHeaders.set('CDN-Cache-Control', politica)
  }

  return new Response(res.body, { status: res.status, headers: resHeaders })
})
