// Geometría del Horizonte. Módulo PURO: el servidor pinta con ella la posición
// final y el navegador la usa para mover las mismas marcas.

/**
 * Días a fracción del ancho. No es lineal a propósito: los próximos 30 días,
 * que son donde se decide algo, ocupan casi la mitad del dibujo, y un año
 * entero cabe sin aplastar lo de esta semana.
 */
export const NODOS: readonly (readonly [dias: number, x: number])[] = [
  [-90, 0.012],
  [-30, 0.05],
  [0, 0.125],
  [7, 0.31],
  [30, 0.56],
  [90, 0.78],
  [365, 0.975],
]

export function posicion(dias: number): number {
  const primero = NODOS[0]!
  const ultimo = NODOS[NODOS.length - 1]!
  if (dias <= primero[0]) return primero[1]
  if (dias >= ultimo[0]) return ultimo[1]
  for (let i = 1; i < NODOS.length; i++) {
    const [d1, x1] = NODOS[i]!
    if (dias > d1) continue
    const [d0, x0] = NODOS[i - 1]!
    return x0 + ((dias - d0) / (d1 - d0)) * (x1 - x0)
  }
  return ultimo[1]
}

/**
 * Reparte en filas las marcas de un carril para que ninguna tape a otra.
 * Va de izquierda a derecha y cada una toma la primera fila con hueco.
 */
export function filas(xs: { clave: string; x: number }[], minimo: number): Map<string, number> {
  const orden = [...xs].sort((a, b) => a.x - b.x || a.clave.localeCompare(b.clave))
  const ocupada: number[] = []
  const salida = new Map<string, number>()
  for (const m of orden) {
    let f = ocupada.findIndex((hasta) => m.x - hasta >= minimo)
    if (f < 0) f = ocupada.length
    ocupada[f] = m.x
    salida.set(m.clave, f)
  }
  return salida
}

/** Alto de una fila de marcas, y lo que sobra arriba y abajo del carril, en píxeles. */
export const FILA = 30
export const MARGEN = 14

/** Cuántas filas hace falta para que nada se tape. */
export const nivelesDe = (reparto: Map<string, number>): number => Math.max(0, ...reparto.values()) + 1

/**
 * Alto del carril, en filas: lo que pide hoy, y dos si algún día de la
 * simulación se juntan. Nunca más de tres: un carril que reserva sitio para su
 * peor día deja la página llena de aire el resto del año.
 */
export const altoCarril = (hoy: number, peorDia: number): number => Math.min(3, Math.max(hoy, Math.min(2, peorDia)))

/**
 * Desplazamiento vertical de cada marca respecto al centro del carril. Si hay
 * más filas que alto, se aprietan como cartas: se siguen viendo todas y la que
 * se apunta sube al frente.
 */
export function acomodar(xs: { clave: string; x: number }[], minimo: number, alto: number): Map<string, number> {
  const reparto = filas(xs, minimo)
  const n = nivelesDe(reparto)
  const libre = alto * FILA + MARGEN - FILA - 4
  const paso = n > 1 ? Math.min(FILA, libre / (n - 1)) : 0
  return new Map([...reparto].map(([clave, f]) => [clave, Math.round((f - (n - 1) / 2) * paso * 10) / 10]))
}

/** Punto del anillo que rodea la marca, como longitud visible sobre 100. */
export const anillo = (fraccion: number): number => Math.round(Math.min(1, Math.max(0, fraccion)) * 1000) / 10
