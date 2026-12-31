// Quién mueve el scroll de la página. Las landings lo llevan con Lenis, que
// pisa cualquier desplazamiento que no pase por él: quien necesite llevar a la
// persona a una parte de la página (la ayuda guiada) se lo pide aquí.
//
// El tipo se importa sin el paquete: preguntar por él no puede descargarlo.

import type Lenis from 'lenis'

let actual: Lenis | null = null

export const registrarDesplazador = (l: Lenis): void => void (actual = l)

/** Null en las páginas con scroll nativo y con movimiento reducido. */
export const desplazador = (): Lenis | null => actual
