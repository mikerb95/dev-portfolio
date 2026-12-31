// Adelantar el tiempo: qué vence y qué aviso llega cada día. Módulo PURO.
//
// No imita las reglas, las ejecuta: cada día simulado pasa por la misma
// `avisosDelDia` del chequeo real, arrastrando las marcas del día anterior.

import { diaDeFecha, diaDeInstante } from '../fecha-co'
import { avisosDelDia } from './avisos'
import { estadoDe, sumarMeses, UMBRALES } from './reglas'
import type { Aviso, Estado, Marcas, Vencimiento } from './tipos'

const DIA = 86_400_000

/** A mitad de la ventana en que el alojamiento renueva (entre 30 y 14 días antes). */
const CERTIFICADO_SE_RENUEVA_A = 20
const CERTIFICADO_DURA = 90

/**
 * Día en que vence `v` cuando el calendario va en `t` (días absolutos).
 *
 * `falla` responde "¿y si no se renueva solo?": nada salta de fecha y todo lo
 * que dependía de un cobro automático termina vencido.
 */
export function venceEn(v: Vencimiento, hoy: number, t: number, falla = false): number | null {
  if (v.vence == null) return null
  let dia = diaDeFecha(v.vence)
  if (!v.auto || falla) return dia

  if (v.tipo === 'certificado') {
    // Si hoy ya está por debajo de la ventana, la renovación automática es
    // justo lo que falló: simular que se arregla sola escondería el problema.
    if (dia - hoy <= UMBRALES.certificado.pronto) return dia
    let renueva = Math.max(dia - CERTIFICADO_SE_RENUEVA_A, hoy + 1)
    while (t >= renueva) {
      dia = renueva + CERTIFICADO_DURA
      renueva = dia - CERTIFICADO_SE_RENUEVA_A
    }
    return dia
  }

  // Un dominio o servicio que ya venció tampoco se renovó solo.
  if (dia < hoy) return dia
  const meses = v.tipo === 'dominio' || v.ciclo === 'annual' ? 12 : v.ciclo === 'quarterly' ? 3 : v.ciclo === 'monthly' ? 1 : 0
  if (!meses) return dia
  const base = dia
  for (let n = 1; dia < t; n++) dia = sumarMeses(base, n * meses)
  return dia
}

export type DiaSimulado = {
  /** Días desde hoy. */
  dia: number
  avisos: Aviso[]
  /** Claves de lo que se renovó solo ese día. */
  renueva: string[]
}

/** Solo devuelve los días en que pasa algo. El día 0 trae lo que saldría en el próximo chequeo. */
export function simular(vs: Vencimiento[], marcas: Marcas, ahora: number, dias: number, falla = false): DiaSimulado[] {
  const hoy = diaDeInstante(ahora)
  const salida: DiaSimulado[] = []
  let previas = marcas
  for (let d = 0; d <= dias; d++) {
    const momento = ahora + d * DIA
    const renueva: string[] = []
    const delDia = vs.map((v) => {
      const dia = venceEn(v, hoy, hoy + d, falla)
      if (d > 0 && dia !== venceEn(v, hoy, hoy + d - 1, falla)) renueva.push(v.clave)
      return dia == null ? v : { ...v, vence: dia * DIA }
    })
    const r = avisosDelDia(delDia, previas, momento)
    previas = r.marcas
    if (r.avisos.length || renueva.length) salida.push({ dia: d, avisos: r.avisos, renueva })
  }
  return salida
}

/** Cuántos hay en cada estado al adelantar `d` días (los sitios caídos no viajan en el tiempo). */
export function contarEstados(vs: Vencimiento[], ahora: number, d = 0, falla = false): Record<Estado, number> {
  const hoy = diaDeInstante(ahora)
  const n: Record<Estado, number> = { overdue: 0, critical: 0, soon: 0, ok: 0 }
  for (const v of vs) {
    const dia = venceEn(v, hoy, hoy + d, falla)
    const e = estadoDe(dia == null ? v : { ...v, vence: dia * DIA }, ahora + d * DIA)
    if (e) n[e]++
  }
  return n
}
