// Cuándo volver a preguntarle al registro por la fecha de un dominio, y qué se
// recuerda de su respuesta. Módulo PURO.

import { diaDeFecha, diasHasta } from '../fecha-co'

const HORA = 3_600_000

/** Lo último que se supo de un dominio. Vive en una sola fila JSON de `app_settings`. */
export type FichaRdap = {
  /** Último intento, haya respondido o no. */
  intento: number
  /** Última vez que respondió con una fecha. */
  ok: number | null
  registrador?: string | null
  /** Estados del registro ("client transfer prohibited", "redemption period"…). */
  estados?: string[]
  /** La fecha que había en el panel cuando el registro la corrigió, y cuándo pasó. */
  antes?: number | null
  cambio?: number | null
}
export type RegistroRdap = Record<string, FichaRdap>

/** Desde aquí se pregunta a diario: es cuando una renovación puede haber pasado (o fallado) ayer. */
export const RDAP_CERCA_DIAS = 45
const RDAP_LEJOS_MS = 7 * 24 * HORA

export function tocaConsultar(ficha: FichaRdap | undefined, vence: number | null, ahora: number): boolean {
  // 20 horas y no 24: el cron no corre siempre al mismo minuto, y con 24 justas
  // una corrida que se adelante cinco minutos se saltaría el día entero.
  if (ficha && ahora - ficha.intento < 20 * HORA) return false
  if (!ficha?.ok || vence == null) return true
  return diasHasta(vence, ahora) <= RDAP_CERCA_DIAS || ahora - ficha.ok >= RDAP_LEJOS_MS
}

export function leerRegistro(json: string | null | undefined): RegistroRdap {
  if (!json) return {}
  try {
    const v = JSON.parse(json) as unknown
    return v && typeof v === 'object' && !Array.isArray(v) ? (v as RegistroRdap) : {}
  } catch {
    // Una fila corrupta solo cuesta volver a preguntar.
    return {}
  }
}

/** Funde la respuesta de hoy con lo que ya se sabía. */
export function anotarConsulta(
  previa: FichaRdap | undefined,
  r: { vence: number | null; registrador: string | null; estados: string[] },
  guardada: number | null,
  ahora: number
): FichaRdap {
  // Si no respondió, lo que se sabía sigue valiendo: solo queda el intento.
  if (r.vence == null) return { ...(previa ?? { ok: null }), intento: ahora }
  const cambio = guardada != null && diaDeFecha(r.vence) !== diaDeFecha(guardada)
  return {
    intento: ahora,
    ok: ahora,
    registrador: r.registrador ?? previa?.registrador ?? null,
    estados: r.estados,
    antes: cambio ? guardada : (previa?.antes ?? null),
    cambio: cambio ? ahora : (previa?.cambio ?? null),
  }
}

// Solo registradores donde el dueño entra directo. Los mayoristas (Tucows,
// Name.com) también figuran cuando el dominio se compró a un revendedor, y
// mandar a renovar al sitio equivocado es peor que no poner el enlace.
const DIRECTOS: [RegExp, string, string][] = [
  [/namecheap/i, 'Namecheap', 'https://www.namecheap.com/'],
  [/godaddy/i, 'GoDaddy', 'https://www.godaddy.com/'],
  [/porkbun/i, 'Porkbun', 'https://porkbun.com/'],
  [/cloudflare/i, 'Cloudflare', 'https://dash.cloudflare.com/'],
  [/hostinger/i, 'Hostinger', 'https://hpanel.hostinger.com/'],
  [/vercel/i, 'Vercel', 'https://vercel.com/dashboard/domains'],
]

/** Nombre legible y, cuando es seguro, a dónde ir a renovar. */
export function dondeSeRenueva(nombre: string | null | undefined): { nombre: string; url: string | null } | null {
  if (!nombre?.trim()) return null
  for (const [re, corto, url] of DIRECTOS) if (re.test(nombre)) return { nombre: corto, url }
  return { nombre: nombre.replace(/,?\s*(inc|llc|ltd|gmbh|s\.?a\.?s?)\.?$/i, '').trim(), url: null }
}
