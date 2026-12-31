// Lo que se decide al anotar o cambiar un vencimiento. Módulo PURO: el
// formulario lo usa para la vista previa y para armar lo que manda a la API.

import { diaDeInstante } from '../fecha-co'
import { simular } from './simulacion'
import type { Ciclo, Estado, Tipo, Vencimiento } from './tipos'

const DIA = 86_400_000
/** Un dominio se puede pagar por diez años: simularlos día por día no aporta nada. */
const MAX_DIAS = 1200

export type TipoAnotable = Extract<Tipo, 'dominio' | 'llave' | 'servicio'>

export type Anotacion = {
  tipo: TipoAnotable
  nombre: string
  proyecto: number | null
  /** 'YYYY-MM-DD', como lo da el campo de fecha; vacío si no se sabe. */
  fecha: string
  auto: boolean
  ciclo: Ciclo
  costo: string
  moneda: 'USD' | 'COP'
  donde: string
}

/**
 * ¿Lo que escribieron en el nombre es la llave misma? Es el error fácil cuando
 * se tiene recién copiada, y ese campo se guarda y se muestra en claro.
 */
export function pareceLlave(texto: string): boolean {
  const t = texto.trim()
  // Sin números es un nombre: "sk-learn-modelos" o "renovacion-hosting" no son llaves.
  if (/\s/.test(t) || !/\d/.test(t)) return false
  if (/^(?:(?:sk|pk|rk|re|gh[opsu]|github_pat|glpat|xox[abpr]|whsec)[-_]|AIza|AKIA|ya29\.|eyJ|SG\.)[\w.-]{8,}$/.test(t)) return true
  // Una palabra larga que mezcla letras y números tampoco se escribe a mano, salvo un dominio.
  return t.length >= 24 && /^[\w\-+/=.]+$/.test(t) && /[A-Za-z]/.test(t) && !/\.[a-z]{2,}$/i.test(t)
}

export function problemaDe(a: Anotacion): string | null {
  if (!a.nombre.trim()) return 'Ponle un nombre para reconocerlo.'
  if (pareceLlave(a.nombre)) return 'Eso parece la llave misma. Escribe solo un nombre, como "API de correo".'
  if (a.tipo === 'dominio' && !/^[^\s]+\.[^\s.]{2,}$/.test(a.nombre.trim())) return 'Escribe el dominio completo, como tusitio.com.'
  // Un dominio sin fecha se puede guardar: la trae el registro. Lo demás no tiene de dónde salir.
  if (a.tipo !== 'dominio' && !a.fecha) return 'Falta la fecha: sin ella no hay nada que avisar.'
  return null
}

/** "45.000" son cuarenta y cinco mil; "12,50", doce con cincuenta. Vacío o ilegible: null. */
export function aNumero(texto: string): number | null {
  const s = texto.replace(/[^\d.,]/g, '')
  if (!s) return null
  const limpio = /^\d{1,3}([.,]\d{3})+$/.test(s) ? s.replace(/[.,]/g, '') : s.replace(/[.,](?=.*[.,])/g, '').replace(',', '.')
  const n = Number(limpio)
  return Number.isFinite(n) ? n : null
}

const CATEGORIA: Record<TipoAnotable, string> = { dominio: 'domain', llave: 'token', servicio: 'subscription' }

/** Lo que recibe POST /api/admin/costs. */
export function cuerpoPara(a: Anotacion): Record<string, unknown> {
  return {
    name: a.nombre.trim(),
    category: CATEGORIA[a.tipo],
    projectId: a.proyecto,
    renewalDate: a.fecha || null,
    // Una llave no se renueva sola ni se cobra: siempre hay que cambiarla a mano.
    autoRenew: a.tipo === 'llave' ? false : a.auto,
    billingCycle: a.tipo === 'llave' ? 'free' : a.tipo === 'dominio' ? 'annual' : a.ciclo,
    cost: a.tipo === 'servicio' ? aNumero(a.costo) : null,
    currency: a.moneda,
    provider: a.donde.trim() || null,
    url: a.tipo === 'dominio' ? `https://${a.nombre.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\/.*$/, '')}` : null,
  }
}

/**
 * Los días en que avisaría, para mostrarlos antes de guardar. Vacío: no avisa.
 * Sale del mismo simulador que el Horizonte, que corre el chequeo de verdad.
 * @param previa último aviso que ya salió por esto, si se está cambiando la fecha.
 */
export function avisosPara(a: Pick<Anotacion, 'tipo' | 'auto' | 'ciclo'>, vence: number, ahora: number, previa?: Estado): number[] {
  const hoy = diaDeInstante(ahora)
  const v: Vencimiento = {
    clave: 'nuevo', tipo: a.tipo, id: 0, nombre: '', carril: '', vence: vence * DIA, auto: a.tipo === 'llave' ? false : a.auto,
    ciclo: a.tipo === 'servicio' ? a.ciclo : null, marca: 'nuevo', enlace: '',
  }
  // Hasta el día siguiente al vencimiento: más allá empieza la vuelta siguiente.
  const dias = Math.min(MAX_DIAS, Math.max(0, vence - hoy + 1))
  return simular([v], previa ? { nuevo: previa } : {}, ahora, dias).filter((d) => d.avisos.length).map((d) => hoy + d.dia)
}

export const aDia = (fecha: string): number | null => {
  const ms = Date.parse(`${fecha}T00:00:00Z`)
  return Number.isNaN(ms) ? null : Math.round(ms / DIA)
}
export const aFecha = (dia: number): string => new Date(dia * DIA).toISOString().slice(0, 10)
