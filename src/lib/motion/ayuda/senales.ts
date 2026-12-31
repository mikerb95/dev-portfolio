// La cuenta detrás del explicador «multitud»: 1.024 equipos y cuántos siguen
// pareciéndose al tuyo después de cada señal.
//
// Módulo puro.

import { unosEn } from '../fingerprint-sala'

/**
 * Las 12 señales del recolector con su peso en bits, de la que menos delata a la
 * que más. Es una copia a propósito (el recolector solo corre en el navegador);
 * un test la compara con el código de `fingerprint-client.ts`.
 */
export const SENALES = [
  { clave: 'touch', bits: 1 },
  { clave: 'deviceMemory', bits: 1 },
  { clave: 'platform', bits: 2 },
  { clave: 'languages', bits: 2 },
  { clave: 'hwConcurrency', bits: 2 },
  { clave: 'timezone', bits: 3 },
  { clave: 'ua', bits: 3 },
  { clave: 'screen', bits: 4 },
  { clave: 'audio', bits: 4 },
  { clave: 'webgl', bits: 5 },
  { clave: 'fonts', bits: 5 },
  { clave: 'canvas', bits: 6 },
] as const

export type ClaveSenal = (typeof SENALES)[number]['clave']

/** 2^10: con cada bit se apaga la mitad, así que diez bastan para dejar a uno. */
export const PERSONAS = 1024
const BITS = 10

/** Cuántos quedan de los 1.024 después de `bits` bits. Tú siempre quedas. */
export const quedan = (bits: number): number => Math.max(1, Math.round(PERSONAS / unosEn(bits)))

/**
 * Un número distinto de 0 a 1023 para cada persona, sin orden visible: si los
 * que comparten señal quedaran en fila, parecería que importa dónde están.
 */
function codigo(i: number): number {
  let x = (i * 677) & 1023
  x ^= x >> 5
  x = (x * 389 + 271) & 1023
  x ^= x >> 4
  x = (x * 181) & 1023
  return x ^ (x >> 5)
}

/**
 * ¿La persona `i` se parece a `yo` en los bits [desde, desde + bits)? Los bits se
 * toman en círculo: así cualquier señal, sola, deja exactamente 1024 / 2^bits.
 */
export function seParece(i: number, yo: number, desde: number, bits: number): boolean {
  const distinto = codigo(i) ^ codigo(yo)
  for (let k = 0; k < Math.min(bits, BITS); k++) if ((distinto >> ((desde + k) % BITS)) & 1) return false
  return true
}

/** Con cuántas de estas señales, en este orden, ya no queda nadie más. */
export function bastan(bits: readonly number[]): number | null {
  let suma = 0
  for (let i = 0; i < bits.length; i++) if ((suma += bits[i]) >= BITS) return i + 1
  return null
}
