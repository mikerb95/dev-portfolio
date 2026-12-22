// Guion de la votación que se ve en la portada de /propuesta/capacitacion-ia.
// Puro y sin DOM: los porcentajes de cada momento salen de los votos que han
// llegado, así la barra nunca muestra algo que los celulares no respondieron.

export type Voto = 'uso' | 'reviso'

export interface Conteo {
  respondieron: number
  uso: number
  reviso: number
}

/** Estado de la pantalla después de cada voto, empezando sin ninguno. */
export function conteos(votos: readonly Voto[]): Conteo[] {
  const estados: Conteo[] = [{ respondieron: 0, uso: 0, reviso: 0 }]
  let reviso = 0
  votos.forEach((voto, i) => {
    if (voto === 'reviso') reviso++
    const pct = Math.round((reviso / (i + 1)) * 100)
    // Se resta y no se redondea aparte: las dos barras siempre suman 100.
    estados.push({ respondieron: i + 1, reviso: pct, uso: 100 - pct })
  })
  return estados
}
