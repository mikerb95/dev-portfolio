// Qué avisos salen hoy. Módulo PURO: es la misma función la que corre cada
// madrugada en el servidor y la que el simulador de la página ejecuta día por
// día. Una copia "para la animación" terminaría prometiendo avisos que no llegan.

import { estadoDe, diasDe, SEVERIDAD, umbralDe } from './reglas'
import { fechaDe, situacion, plural } from './textos'
import type { Aviso, Estado, Marcas, Tipo, Vencimiento } from './tipos'

/** Prefijo de la marca en `app_settings`. Los dos primeros ya existen en producción. */
export const PREFIJO: Partial<Record<Tipo, string>> = {
  dominio: 'domain_alert',
  certificado: 'ssl_alert',
  servicio: 'service_alert',
  llave: 'token_alert',
  cobro: 'invoice_alert',
}

/** Lo que revisa el chequeo diario. Los certificados los ve uptime-check en cada sondeo. */
export const TIPOS_DEL_CHEQUEO: Tipo[] = ['dominio', 'servicio', 'llave', 'cobro']

export const claveMarca = (tipo: Tipo, id: number): string | null => {
  const p = PREFIJO[tipo]
  return p ? `${p}:${id}` : null
}

/** Solo se avisa cuando algo empeora: el mismo mensaje cada mañana enseña a ignorarlo. */
export const empeora = (estado: Estado, previo: Estado | undefined): boolean =>
  estado !== 'ok' && SEVERIDAD[estado] > (previo ? (SEVERIDAD[previo] ?? 0) : 0)

/**
 * @returns los avisos de hoy y las marcas con que hay que quedarse. Lo que ya
 * no está en alerta sale de las marcas, para que el año que viene vuelva a avisar.
 */
export function avisosDelDia(vs: Vencimiento[], marcas: Marcas, ahora: number, forzar = false): { avisos: Aviso[]; marcas: Marcas } {
  const avisos: Aviso[] = []
  const nuevas: Marcas = {}
  for (const v of vs) {
    const clave = v.marca
    const desde = umbralDe(v).avisa
    const estado = estadoDe(v, ahora)
    const dias = diasDe(v, ahora)
    if (!clave || !desde || !estado || estado === 'ok' || dias == null) continue
    if (SEVERIDAD[estado] < SEVERIDAD[desde]) continue
    nuevas[clave] = estado
    if (forzar || empeora(estado, marcas[clave])) avisos.push({ v, estado, dias })
  }
  avisos.sort((a, b) => a.dias - b.dias)
  return { avisos, marcas: nuevas }
}

const SUJETO: Partial<Record<Tipo, (v: Vencimiento) => string>> = {
  certificado: (v) => `El certificado de ${v.nombre}`,
  // Muchas ya se llaman "Llave de algo": sin esto el aviso diría "La llave Llave de algo".
  llave: (v) => (/^(llave|token|clave)\b/i.test(v.nombre) ? v.nombre : `La llave ${v.nombre}`),
  cobro: (v) => `La cuenta ${v.nombre}`,
}

/** Sin nombre del cliente ni monto: el aviso pasa por un servidor ajeno (ntfy). */
export function textoAviso(a: Aviso, ahora: number): string {
  const quien = SUJETO[a.v.tipo]?.(a.v) ?? a.v.nombre
  if (a.v.tipo === 'cobro') return `${quien} lleva ${situacion(a.v, a.dias, ahora)}`
  const f = a.v.vence != null ? ` (${fechaDe(a.v.vence, ahora)})` : ''
  return `${quien} ${situacion(a.v, a.dias, ahora)}${f}`
}

export function redactar(avisos: Aviso[], ahora: number): { titulo: string; lineas: string[]; prioridad: 3 | 4 | 5 } {
  const lineas = avisos.map((a) => textoAviso(a, ahora))
  const titulo =
    avisos.length === 1 ? lineas[0]! : `${plural(avisos.length, 'vencimiento')} por atender`
  const apaga = avisos.filter((a) => a.v.tipo !== 'cobro')
  const prioridad = apaga.some((a) => a.estado !== 'soon') ? 5 : apaga.length ? 4 : 3
  return { titulo, lineas, prioridad }
}

/**
 * El chequeo corre a las 3 de la mañana en Colombia y sus avisos más graves
 * suenan aunque el celular esté en silencio. Entre las 9 de la noche y las 8 de
 * la mañana se le pide al servidor de avisos que los entregue a las 8.
 *
 * @returns el momento de entrega en segundos, o undefined si ya es hora.
 */
export function horaDeEntrega(ahora: number): number | undefined {
  const HORA = 3_600_000
  const enColombia = ahora - 5 * HORA
  const hora = Math.floor((enColombia % (24 * HORA)) / HORA)
  if (hora >= 8 && hora < 21) return undefined
  const medianoche = enColombia - (enColombia % (24 * HORA))
  const ocho = medianoche + (hora >= 21 ? 32 : 8) * HORA + 5 * HORA
  return Math.round(ocho / 1000)
}
