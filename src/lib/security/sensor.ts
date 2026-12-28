// Sensor: pega el clasificador (puro) con el registro (DB) y la extracción de
// metadatos de request. Es el punto que llaman el middleware y el 404.
//
// Aquí solo se clasifica y se registra. Quien decide bloquear es el middleware
// con la clasificación que esto devuelve, y solo si la regla lo permite
// (`bloquea`): una regla nueva y dudosa nace observando y se promueve a bloquear
// con datos reales delante, como se despliega un WAF de verdad.

import { clientIp } from '../device-info'
import { classify, type Classification, type Severity } from './classify'
import { recordSecurityEvent } from './events'
import { waitUntil as vercelWaitUntil } from '@vercel/functions'
import { pedidaPorOtraPagina } from './bloqueo-politica'

type WaitUntil = (p: Promise<unknown>) => void

// El adapter de Astro para Vercel no pone `waitUntil` en el contexto del
// middleware, así que sin esto la escritura quedaba suelta (`void promise`) y
// Vercel podía congelar la función antes de que llegara a Turso: se perdían
// eventos justo en los picos de ataque. El de @vercel/functions lee el contexto
// del request que inyecta el runtime; fuera de Vercel (dev, tests) es no-op y
// la promesa sigue su curso igual.
function keepAlive(promise: Promise<unknown>, waitUntil: WaitUntil = vercelWaitUntil): void {
  try {
    waitUntil(promise)
  } catch {
    // Fail-open: sin waitUntil la promesa corre igual, solo sin garantía.
  }
}

/**
 * Regla con la que se registra un honeypot pedido por OTRA PÁGINA (ver
 * `vieneDeNavegador`). Se anota igual, pero nunca bloquea la IP.
 */
export const HONEYPOT_NAVEGADOR = 'honeypot.navegador'

/**
 * ¿Lo pidió una página (otra web, o la mía) y no una persona o un escáner?
 * Un navegador pide lo que una página le dice: un `<img
 * src="https://codebymike.net/wp-login.php">` en cualquier web hacía que quien
 * la abriera (un cliente, yo mismo, o un salón entero tras el mismo wifi)
 * quedara bloqueado en todo el sitio.
 *
 * Hasta dic 2026 bastaba con traer `Sec-Fetch-Mode`, y eso dejaba fuera del
 * bloqueo a cualquier escáner que imitara a Chrome (cientos de IPs al mes). La
 * pregunta correcta es QUIÉN originó la petición, y eso lo dice
 * `Sec-Fetch-Site`: ver `pedidaPorOtraPagina` en bloqueo-politica.ts.
 */
export function vieneDeNavegador(headers: Headers): boolean {
  return pedidaPorOtraPagina(headers)
}

// Cabeceras, aparte del user-agent, donde viajan Log4Shell y Shellshock porque
// los servidores suelen registrarlas. Ni cookies ni Authorization: traen
// credenciales y no hace falta tocarlas.
const CABECERAS_A_MIRAR = ['referer', 'x-api-version', 'x-forwarded-for', 'accept-language', 'origin']

export type ObserveInput = {
  method: string
  /** pathname sin query. */
  path: string
  /** query string sin el '?' inicial. */
  query?: string
  headers: Headers
  statusCode?: number | null
  action?: 'logged' | 'rate_limited' | 'blocked' | 'honeypot'
}

/**
 * Clasifica el request y, si es hostil, dispara el registro (sin esperarlo).
 * Devuelve la clasificación (o null) de forma síncrona para que el llamador
 * pueda reaccionar. NUNCA lanza: cualquier fallo = sin observación (fail-open).
 *
 * `waitUntil` mantiene viva la escritura tras enviar la respuesta sin
 * bloquearla; por defecto es el de @vercel/functions (ver `keepAlive`).
 */
export function observeRequest(
  input: ObserveInput,
  waitUntil?: WaitUntil
): Classification | null {
  let classification: Classification | null = null
  try {
    classification = classify({
      method: input.method,
      path: input.path,
      query: input.query,
      userAgent: input.headers.get('user-agent'),
      cabeceras: CABECERAS_A_MIRAR.map((h) => input.headers.get(h)),
    })
    if (!classification) return null
    // Lo que pidió otra página se registra con menos severidad: así no cuenta
    // para la ráfaga de alta severidad del cron, ni como ruta previa al decidir
    // un bloqueo de 7 días (ver bloqueo-ataque.ts).
    if (vieneDeNavegador(input.headers)) {
      classification =
        classification.category === 'honeypot'
          ? { ...classification, severity: 'medium', ruleId: HONEYPOT_NAVEGADOR }
          : { ...classification, severity: 'low' }
    }

    const promise = recordSecurityEvent({
      classification,
      ip: clientIp(input.headers),
      method: input.method,
      path: input.path,
      query: input.query ?? null,
      userAgent: input.headers.get('user-agent'),
      country: input.headers.get('x-vercel-ip-country'),
      asn: input.headers.get('x-vercel-ip-as-number'),
      statusCode: input.statusCode ?? null,
      action: input.action ?? (classification.category === 'honeypot' ? 'honeypot' : 'logged'),
    })
    keepAlive(promise, waitUntil)
  } catch {
    // Fail-open.
  }
  return classification
}

export type EnforcementEvent = {
  category: string
  severity: Severity
  ruleId: string
  action: 'rate_limited' | 'blocked'
  statusCode: number
  method: string
  path: string
  query?: string
  headers: Headers
}

/**
 * Registra un evento de enforcement (bloqueo o rate limit) reutilizando la
 * extracción de metadatos del request. Fire-and-forget, nunca lanza.
 */
export function recordEnforcementEvent(e: EnforcementEvent): void {
  try {
    keepAlive(recordSecurityEvent({
      classification: { category: e.category, severity: e.severity, ruleId: e.ruleId },
      ip: clientIp(e.headers),
      method: e.method,
      path: e.path,
      query: e.query ?? null,
      userAgent: e.headers.get('user-agent'),
      country: e.headers.get('x-vercel-ip-country'),
      asn: e.headers.get('x-vercel-ip-as-number'),
      statusCode: e.statusCode,
      action: e.action,
    }))
  } catch {
    // Fail-open.
  }
}
