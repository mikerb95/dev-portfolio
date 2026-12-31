// Dónde va la ficha para no tapar lo que explica. Módulo PURO.
//
// La geometría de base es la de la ayuda guiada. Lo que se añade es el caso que
// allí no se da: aquí las fichas son altas y sus anclas están a media pantalla,
// donde no cabe ni arriba ni abajo. Entonces va al lado.

import { ANGOSTO, ubicarFicha, type Caja, type Sitio } from '../ayuda/geometria'

const SEP = 12
const M = 12

const seTocan = (a: Caja, b: Caja) => a.left < b.left + b.width && b.left < a.left + a.width && a.top < b.top + b.height && b.top < a.top + a.height

export function lugarFicha(ancla: Caja, alto: number, vw: number, vh: number, ancho = 320): Sitio {
  const s = ubicarFicha(ancla, alto, vw, vh, ancho)
  if (vw < ANGOSTO || !seTocan(s, ancla)) return s
  const der = ancla.left + ancla.width + SEP
  const izq = ancla.left - SEP - ancho
  const lado = der + ancho <= vw - M ? 'derecha' : izq >= M ? 'izquierda' : null
  if (!lado) return s
  const top = Math.max(M, Math.min(vh - M - alto, ancla.top + ancla.height / 2 - alto / 2))
  return { ...s, top, left: lado === 'derecha' ? der : izq, lado }
}
