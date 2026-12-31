// Cuándo algo pasa a ser un problema, y cuál va primero. Módulo PURO.

import { DOMAIN_ALERT_CRITICAL_DAYS, DOMAIN_ALERT_SOON_DAYS } from '../domains'
import { diaDeFecha, diaDeInstante, diasHasta } from '../fecha-co'
import type { Ciclo, Estado, Tipo, Vencimiento } from './tipos'

export type Umbral = {
  /** Desde cuántos días antes entra en la lista. */
  pronto: number
  /** Desde cuántos días antes es urgente. */
  critico: number
  /** Desde qué estado llega un aviso al celular. null: solo se ve en la página. */
  avisa: Exclude<Estado, 'ok'> | null
}

const COSA_QUE_SE_APAGA: Umbral = { pronto: DOMAIN_ALERT_SOON_DAYS, critico: DOMAIN_ALERT_CRITICAL_DAYS, avisa: 'soon' }

export const UMBRALES: Record<Tipo, Umbral> = {
  dominio: COSA_QUE_SE_APAGA,
  servicio: COSA_QUE_SE_APAGA,
  llave: COSA_QUE_SE_APAGA,
  // El alojamiento renueva el certificado entre 30 y 14 días antes. Avisar
  // desde el día 30 era avisar de que todo iba bien.
  certificado: { pronto: 13, critico: 7, avisa: 'soon' },
  // Antes de la fecha no hay nada que hacer con una cuenta: solo esperar.
  cobro: { pronto: 3, critico: 0, avisa: 'overdue' },
  hito: { pronto: 7, critico: 2, avisa: null },
  seguimiento: { pronto: 2, critico: 0, avisa: null },
  // Un sitio no vence. Su aviso de caída sale en el momento, desde uptime-check.
  sitio: { pronto: 0, critico: 0, avisa: null },
}

/** Lo que se cobra cada mes vive siempre a menos de 30 días: necesita otra vara. */
const MENSUAL: Umbral = { pronto: 7, critico: 2, avisa: 'soon' }
/** Y si además se renueva solo, avisar sería el mismo mensaje todos los meses. */
const MENSUAL_SOLO: Umbral = { ...MENSUAL, avisa: null }

/** Lo que se cobra "por uso" también llega una vez al mes, solo que con otro valor. */
export const esMensual = (ciclo: Ciclo | null | undefined): boolean => ciclo === 'monthly' || ciclo === 'usage'

export function umbralDe(v: Pick<Vencimiento, 'tipo' | 'ciclo' | 'auto'>): Umbral {
  if (v.tipo === 'servicio' && esMensual(v.ciclo)) return v.auto ? MENSUAL_SOLO : MENSUAL
  return UMBRALES[v.tipo]
}

export function estadoPorDias(dias: number, u: Umbral): Estado {
  if (dias < 0) return 'overdue'
  if (dias <= u.critico) return 'critical'
  if (dias <= u.pronto) return 'soon'
  return 'ok'
}

/** Días de calendario que faltan, o null si no hay fecha. */
export const diasDe = (v: Pick<Vencimiento, 'vence'>, ahora: number): number | null =>
  v.vence == null ? null : diasHasta(v.vence, ahora)

export function estadoDe(v: Vencimiento, ahora: number): Estado | null {
  if (v.salud === 'caido') return 'overdue'
  if (v.salud === 'lento') return 'soon'
  const dias = diasDe(v, ahora)
  return dias == null ? null : estadoPorDias(dias, umbralDe(v))
}

/** Para fechas sueltas que no son un Vencimiento completo (el panel, el asistente). */
export const estadoDeFecha = (tipo: Tipo, vence: Date | null | undefined, ahora = Date.now(), ciclo?: Ciclo | null, auto = false) =>
  vence ? estadoPorDias(diasHasta(vence.getTime(), ahora), umbralDe({ tipo, ciclo, auto })) : null

export const SEVERIDAD: Record<Estado, number> = { ok: 0, soon: 1, critical: 2, overdue: 3 }

// Lo que apaga algo va antes que un compromiso atrasado del mismo nivel: una
// cuenta puede esperar un día más, un dominio en su último día no.
const SE_APAGA = { overdue: 90, critical: 75, soon: 45, ok: 0 } as const
const COMPROMISO = { overdue: 70, critical: 58, soon: 30, ok: 0 } as const
const AJUSTE: Record<Tipo, number> = { sitio: 9, dominio: 6, certificado: 5, llave: 4, servicio: 2, cobro: 3, hito: 2, seguimiento: 0 }

export function gravedad(v: Vencimiento, estado: Estado): number {
  if (estado === 'ok') return 0
  const base = v.tipo === 'cobro' || v.tipo === 'hito' || v.tipo === 'seguimiento' ? COMPROMISO : SE_APAGA
  return base[estado] + AJUSTE[v.tipo] + (v.auto ? 0 : 0.5)
}

/** ¿Hay algo que Mike pueda hacer hoy? Un cobro mensual que pasa solo no pide nada. */
export const pideAccion = (v: Vencimiento, estado: Estado | null): boolean =>
  !!estado && estado !== 'ok' && !(v.tipo === 'servicio' && esMensual(v.ciclo) && v.auto)

/** Lo que hay que atender, de lo más grave a lo menos; a igual gravedad, lo más próximo. */
export function porAtender(vs: Vencimiento[], ahora: number): { v: Vencimiento; estado: Exclude<Estado, 'ok'>; dias: number | null }[] {
  return vs
    .map((v) => ({ v, estado: estadoDe(v, ahora), dias: diasDe(v, ahora) }))
    .filter((x): x is { v: Vencimiento; estado: Exclude<Estado, 'ok'>; dias: number | null } => pideAccion(x.v, x.estado))
    .sort((a, b) => gravedad(b.v, b.estado) - gravedad(a.v, a.estado) || (a.dias ?? 0) - (b.dias ?? 0) || a.v.nombre.localeCompare(b.v.nombre, 'es'))
}

/** Cada cuántos meses vuelve a cobrarse. */
export const MESES: Partial<Record<Ciclo, number>> = { monthly: 1, usage: 1, quarterly: 3, annual: 12 }

/** El mismo día, `meses` después. El 31 de enero más un mes es el 28 de febrero, no el 3 de marzo. */
export function sumarMeses(dia: number, meses: number): number {
  const d = new Date(dia * 86_400_000)
  const dd = d.getUTCDate()
  const destino = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + meses, 1))
  const ultimo = new Date(Date.UTC(destino.getUTCFullYear(), destino.getUTCMonth() + 1, 0)).getUTCDate()
  return Math.round(Date.UTC(destino.getUTCFullYear(), destino.getUTCMonth(), Math.min(dd, ultimo)) / 86_400_000)
}

/**
 * Próximo cobro de un servicio que se renueva solo. La fecha anotada se queda
 * en el pasado apenas pasa el primer cobro, porque nadie la vuelve a tocar: sin
 * esto, todo lo que funciona bien acabaría marcado como vencido.
 */
export function proximoCobro(vence: number, ciclo: Ciclo | null | undefined, ahora: number): number {
  const meses = ciclo ? MESES[ciclo] : undefined
  const hoy = diaDeInstante(ahora)
  const base = diaDeFecha(vence)
  if (!meses || base >= hoy) return vence
  // Siempre desde la fecha original: sumar mes a mes perdería el día 31.
  let n = Math.max(1, Math.floor((hoy - base) / (meses * 31)))
  while (sumarMeses(base, n * meses) < hoy) n++
  return sumarMeses(base, n * meses) * 86_400_000
}

/** Cuánto se quemó ya del plazo de aviso: 0 recién entra, 1 llegó al día. */
export function mechaQuemada(dias: number, u: Umbral): number {
  if (dias <= 0) return 1
  return Math.min(1, Math.max(0, 1 - dias / Math.max(1, u.pronto)))
}
