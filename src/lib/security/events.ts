// Registro de eventos de seguridad (el "sensor" del micro-SIEM). El middleware
// y el 404 llaman a recordSecurityEvent tras clasificar un request hostil.
//
// Garantías (ver docs/plan-security-observability.md):
//  - Fire-and-forget: registrar NUNCA bloquea ni retrasa la respuesta y NUNCA
//    lanza (fail-open). Un fallo de Turso se traga silenciosamente.
//  - La escritura sobrevive a la respuesta: se registra en `waitUntil` aquí
//    mismo. Muchos endpoints llaman con `void recordSecurityEvent(...)`, y en
//    Vercel una promesa suelta puede morir al congelarse la función.
//  - Dedupe de ráfagas: un scan de 500 rutas del mismo origen no genera 500
//    escrituras. Colapsamos por (ip+ruleId) en una ventana de 1s: un insert al
//    abrirla y, si hubo más golpes, UN update al cerrarla con el total.

import { waitUntil } from '@vercel/functions'
import { sql } from 'drizzle-orm'
import { db } from '../../db'
import { securityEvents } from '../../db/schema'
import { isAuditCategory } from './audit'
import type { Severity } from './classify'
import { claveDeRed } from './bloqueo-politica'
import { huellaDeRed } from './huella'
import { truncate } from './redact'
import { clientIp } from '../device-info'

// Más laxo que Classification: `category` es texto libre en el esquema, así que
// el enforcement (bloqueos, rate limit) puede registrar categorías sintéticas
// que no son firmas del clasificador (p.ej. 'blocklist', 'api_abuse').
export type EventClassification = {
  category: string
  severity: Severity
  ruleId: string
}

export type SecurityEventInput = {
  classification: EventClassification
  ip?: string | null
  method?: string
  path: string
  query?: string | null
  userAgent?: string | null
  country?: string | null
  asn?: string | null
  statusCode?: number | null
  action?: 'logged' | 'rate_limited' | 'blocked' | 'honeypot'
}

// Ventana de deduplicación por (ip+ruleId). Mapa en memoria por instancia.
const DEDUPE_MS = 1_000
const DEDUPE_MAX_KEYS = 5_000

type Rafaga = {
  /** Cuándo se abrió la ventana (ms). */
  at: number
  /** Id de la fila abierta; null si el insert falló. */
  fila: Promise<number | null>
  /** Golpes contados en memoria que aún no están en la fila. */
  pendientes: number
  /** Escritura programada al cierre de la ventana. */
  cierre: Promise<void> | null
}
const dedupe = new Map<string, Rafaga>()

function pruneDedupe(now: number): void {
  if (dedupe.size <= DEDUPE_MAX_KEYS) return
  for (const [k, v] of dedupe) if (now - v.at >= DEDUPE_MS) dedupe.delete(k)
  if (dedupe.size > DEDUPE_MAX_KEYS) dedupe.clear()
}

/** Pide a la plataforma que no congele la función hasta que termine la escritura. */
function mantenerViva(p: Promise<unknown>): void {
  try {
    waitUntil(p)
  } catch {
    // Fail-open: la promesa corre igual, solo sin garantía.
  }
}

/** Construye los valores de fila a partir del input (parte pura del registro). */
export function buildEventRow(input: SecurityEventInput, at: Date) {
  const { classification: c } = input
  return {
    at,
    ip: truncate(input.ip, 64),
    ipHash: huellaDeRed(input.ip),
    method: truncate(input.method, 12),
    path: truncate(input.path, 512)!,
    query: truncate(input.query, 200),
    userAgent: truncate(input.userAgent, 300),
    country: truncate(input.country, 8),
    asn: truncate(input.asn, 32),
    category: c.category,
    severity: c.severity,
    action: input.action ?? 'logged',
    statusCode: input.statusCode ?? null,
    ruleId: c.ruleId,
    hits: 1,
  }
}

async function insertar(input: SecurityEventInput, at: number, hits = 1): Promise<number | null> {
  const row = { ...buildEventRow(input, new Date(at)), hits }
  const inserted = await db.insert(securityEvents).values(row).returning({ id: securityEvents.id })
  return inserted[0]?.id ?? null
}

/** Al cerrarse la ventana, suma de una vez los golpes que se contaron en memoria. */
async function cerrarRafaga(r: Rafaga, ultimo: SecurityEventInput): Promise<void> {
  // Con tope: si el reloj del servidor se atrasa, la función no puede quedar viva minutos.
  const falta = Math.min(DEDUPE_MS, Math.max(0, r.at + DEDUPE_MS - Date.now()))
  await new Promise((listo) => setTimeout(listo, falta))
  const n = r.pendientes
  r.pendientes = 0
  r.cierre = null
  const id = await r.fila
  // Si la fila nunca se llegó a crear, los golpes no se pierden: abren la suya.
  if (id === null) await insertar(ultimo, r.at, n)
  else
    await db
      .update(securityEvents)
      .set({ hits: sql`${securityEvents.hits} + ${n}` })
      .where(sql`${securityEvents.id} = ${id}`)
}

async function registrar(input: SecurityEventInput): Promise<void> {
  const now = Date.now()
  // El rastro de auditoría no se colapsa: revelar dos credenciales en el mismo
  // segundo son dos hechos con dos rutas distintas, y juntarlos borraba el segundo.
  if (isAuditCategory(input.classification.category)) {
    await insertar(input, now)
    return
  }

  // Por red y no por dirección: en IPv6, rotar dentro del /64 daba una fila por golpe.
  const key = `${input.ip ? claveDeRed(input.ip) : 'unknown'}:${input.classification.ruleId}`
  pruneDedupe(now)
  const abierta = dedupe.get(key)
  if (abierta && now - abierta.at < DEDUPE_MS) {
    abierta.pendientes++
    if (!abierta.cierre) {
      // El update va al cierre de la ventana y sin que nadie lo espere: quien
      // registra con `await` no debe pagar ese segundo.
      abierta.cierre = cerrarRafaga(abierta, input).catch(() => {})
      mantenerViva(abierta.cierre)
    }
    return
  }

  // La ventana se abre ANTES de esperar el insert. Abriéndola después, los
  // golpes que llegaban mientras tanto (justo los de una ráfaga) no la veían y
  // cada uno insertaba su propia fila.
  const fila = insertar(input, now).catch(() => null)
  dedupe.set(key, { at: now, fila, pendientes: 0, cierre: null })
  await fila
}

/**
 * Registra un evento de seguridad sin bloquear el request. Devuelve una promesa
 * que SIEMPRE resuelve (nunca rechaza); lo normal es no esperarla. En una ráfaga
 * resuelve enseguida: el recuento se escribe después, por su cuenta.
 */
export function recordSecurityEvent(input: SecurityEventInput): Promise<void> {
  // Fail-open: el sensor jamás tumba el request.
  const p = registrar(input).catch(() => {})
  mantenerViva(p)
  return p
}

/**
 * Rastro de una acción sensible del panel (revelar la bóveda, ver como
 * cliente, revocar sesiones…). Va con categoría de auditoría, así que no
 * cuenta como amenaza en ninguna vista (ver lib/security/audit.ts).
 *
 * Quien llama la espera (`await`) a propósito: son acciones raras, el insert
 * es uno solo, y así el rastro queda escrito antes de responder. Nunca lanza.
 */
export function recordAdminEvent(
  request: Request,
  ruleId: string,
  opts: { severity?: Severity; statusCode?: number } = {}
): Promise<void> {
  const url = new URL(request.url)
  return recordSecurityEvent({
    ip: clientIp(request.headers),
    classification: { category: 'admin_action', severity: opts.severity ?? 'low', ruleId },
    method: request.method,
    path: url.pathname,
    query: url.search.replace(/^\?/, '') || null,
    userAgent: request.headers.get('user-agent'),
    statusCode: opts.statusCode ?? 200,
  })
}

/** Solo para tests: limpia el estado de deduplicación entre casos. */
export function _resetDedupe(): void {
  dedupe.clear()
}
