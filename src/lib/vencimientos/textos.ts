// Lo que la página, el celular y las fichas dicen de cada vencimiento.
// Módulo PURO. Un solo sitio para las frases: si el aviso y la página lo
// cuentan distinto, uno de los dos parece equivocado.

import { diaDeFecha, diaDeInstante } from '../fecha-co'
import type { Estado, Tipo, Vencimiento } from './tipos'

export const NOMBRE_TIPO: Record<Tipo, { uno: string; varios: string }> = {
  dominio: { uno: 'Dominio', varios: 'Dominios' },
  certificado: { uno: 'Certificado', varios: 'Certificados' },
  sitio: { uno: 'Sitio', varios: 'Sitios' },
  servicio: { uno: 'Servicio', varios: 'Servicios' },
  llave: { uno: 'Llave', varios: 'Llaves' },
  cobro: { uno: 'Cobro', varios: 'Cobros' },
  hito: { uno: 'Entrega', varios: 'Entregas' },
  seguimiento: { uno: 'Seguimiento', varios: 'Seguimientos' },
}

export const NOMBRE_ESTADO: Record<Estado, string> = {
  overdue: 'Vencido',
  critical: 'Urgente',
  soon: 'Se acerca',
  ok: 'Al día',
}

// A mano y no con Intl: Node y cada navegador escriben "5 ene" o "5 de ene"
// según su versión, y el texto del servidor cambiaría al arrancar el simulador.
const MES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']
const MES_LARGO = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
const SEMANA = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado']

const partes = (dia: number) => {
  const d = new Date(dia * 86_400_000)
  return { d: d.getUTCDate(), m: d.getUTCMonth(), a: d.getUTCFullYear(), s: d.getUTCDay() }
}

/** "5 ene"; con el año solo cuando sin él se confundiría con el de ahora. */
export function fechaDeDia(dia: number, hoy: number): string {
  const p = partes(dia)
  return Math.abs(dia - hoy) > 330 ? `${p.d} ${MES[p.m]} ${p.a}` : `${p.d} ${MES[p.m]}`
}

export function fechaLargaDeDia(dia: number): string {
  const p = partes(dia)
  return `${p.d} de ${MES_LARGO[p.m]} de ${p.a}`
}

export const diaDeSemana = (dia: number): string => SEMANA[partes(dia).s]!

export const fechaDe = (ms: number, ahora: number): string => fechaDeDia(diaDeFecha(ms), diaDeInstante(ahora))

const plural = (n: number, uno: string, varios = `${uno}s`) => `${n} ${n === 1 ? uno : varios}`
export { plural }

/** "hoy", "mañana", "en 5 días", "ayer", "hace 3 días". */
export function cuando(dias: number): string {
  if (dias === 0) return 'hoy'
  if (dias === 1) return 'mañana'
  if (dias === -1) return 'ayer'
  return dias > 0 ? `en ${dias} días` : `hace ${-dias} días`
}

/** Tiempo transcurrido, para lo que se mide desde un momento y no hacia una fecha. */
export function haceCuanto(ms: number, ahora: number): string {
  const min = Math.max(0, Math.round((ahora - ms) / 60_000))
  if (min < 2) return 'hace un momento'
  if (min < 90) return `hace ${min} min`
  const h = Math.round(min / 60)
  if (h < 36) return `hace ${h} h`
  return `hace ${plural(Math.round(h / 24), 'día')}`
}

/** La situación en una frase, para poner detrás del nombre. */
export function situacion(v: Vencimiento, dias: number | null, ahora: number): string {
  if (v.salud === 'caido') return v.desde ? `caído ${haceCuanto(v.desde, ahora)}` : 'caído'
  if (v.salud === 'lento') return v.detalle ? `responde lento, ${v.detalle}` : 'responde lento'
  if (dias == null) return 'sin fecha'
  if (v.tipo === 'cobro') {
    const van = v.desde ? diaDeInstante(ahora) - diaDeFecha(v.desde) : null
    if (dias < 0) return van != null ? `${plural(van, 'día')} sin pagar` : `venció ${cuando(dias)}`
    return v.supuesta && van != null ? `enviada ${cuando(-van)}` : `vence ${cuando(dias)}`
  }
  if (v.tipo === 'hito') return dias < 0 ? `atrasada ${plural(-dias, 'día')}` : `se entrega ${cuando(dias)}`
  if (v.tipo === 'seguimiento') return `${dias < 0 ? 'tocaba' : 'toca'} ${cuando(dias)}`
  if (v.tipo === 'servicio' && v.auto && dias >= 0) return `se cobra ${cuando(dias)}`
  if (v.tipo === 'llave') return `${dias < 0 ? 'caducó' : 'caduca'} ${cuando(dias)}`
  return `${dias < 0 ? 'venció' : 'vence'} ${cuando(dias)}`
}

/** Qué pasa si nadie hace nada. Es lo que convierte una fecha en una decisión. */
export function consecuencia(v: Vencimiento, estado: Estado | null, dias: number | null, ahora: number): string {
  const f = v.vence != null ? fechaDe(v.vence, ahora) : null
  switch (v.tipo) {
    case 'dominio':
      if (estado === 'overdue') return 'El sitio y los correos pueden apagarse en cualquier momento. Todavía se puede recuperar.'
      return v.auto
        ? 'Se renueva solo si la tarjeta del registrador sigue vigente. Si el cobro falla, ese día se apagan el sitio y los correos.'
        : 'Nadie lo va a renovar por ti. Si llega el día sin pagar, se apagan el sitio y los correos.'
    case 'certificado':
      if (estado === 'overdue') return 'Quien entra ve una advertencia de sitio no seguro antes de la página.'
      if (estado === 'ok') return 'El alojamiento lo renueva solo, entre 30 y 14 días antes de la fecha.'
      return 'Ya debía estar renovado y no pasó. Ese día el navegador empieza a mostrar "sitio no seguro".'
    case 'sitio':
      return v.salud === 'caido' ? 'Nadie puede entrar mientras siga así.' : 'Abre, pero tarda más del límite que le pusiste en Monitoreo.'
    case 'servicio':
      if (estado === 'overdue') return 'Si no se pagó, el servicio puede estar cortado o por cortarse.'
      return v.auto ? `Se cobra solo${v.detalle ? `: ${v.detalle}` : ''}.` : `Si no lo pagas antes, se corta${v.detalle ? `. Cuesta ${v.detalle}` : ''}.`
    case 'llave':
      return estado === 'overdue'
        ? 'Lo que la usaba dejó de funcionar, y el proveedor no avisa.'
        : 'Ese día deja de funcionar todo lo que la usa, y el proveedor no avisa.'
    case 'cobro':
      if (estado === 'overdue') return `Nadie la ha marcado como pagada${v.quien ? `. Le toca a ${v.quien}` : ''}.`
      return v.supuesta ? 'No tiene fecha límite escrita: se cuentan 30 días desde que la enviaste.' : `Tiene plazo hasta el ${f}.`
    case 'hito':
      return dias != null && dias < 0 ? 'La fecha que le diste al cliente ya pasó.' : 'Es la fecha que le diste al cliente.'
    case 'seguimiento':
      return v.detalle ? `Quedaste en: ${v.detalle}` : 'Quedaste en escribirle.'
  }
}
