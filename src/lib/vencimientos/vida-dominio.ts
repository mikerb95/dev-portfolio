// Qué le pasa a un dominio después de su fecha. Módulo PURO.
//
// Plazos de los dominios genéricos según ICANN: hasta 45 días de gracia (cada
// registrador decide cuántos da), 30 de rescate y 5 de borrado. Los de país
// (.co, .mx) siguen reglas propias, y la página lo dice.

export type FaseId = 'activo' | 'gracia' | 'rescate' | 'borrado' | 'libre'

export type Fase = {
  id: FaseId
  nombre: string
  /** Días contados desde el vencimiento. */
  desde: number
  hasta: number
}

export const FASES: readonly Fase[] = [
  { id: 'activo', nombre: 'Activo', desde: -Infinity, hasta: 0 },
  { id: 'gracia', nombre: 'Gracia', desde: 0, hasta: 45 },
  { id: 'rescate', nombre: 'Rescate', desde: 45, hasta: 75 },
  { id: 'borrado', nombre: 'Borrado', desde: 75, hasta: 80 },
  { id: 'libre', nombre: 'Libre', desde: 80, hasta: Infinity },
]

// Los estados que devuelve el registro mandan sobre la cuenta de días: un
// registrador puede dar menos gracia que el máximo.
const POR_REGISTRO: [RegExp, FaseId][] = [
  [/pending delete/i, 'borrado'],
  [/redemption/i, 'rescate'],
  [/auto ?renew period/i, 'gracia'],
]

/** Fase en que está un dominio al que le faltan `dias` (negativo: ya venció). */
export function faseDe(dias: number, estados: string[] = []): FaseId {
  if (dias < 0) {
    for (const [re, fase] of POR_REGISTRO) if (estados.some((e) => re.test(e))) return fase
  }
  const pasados = -dias
  // El día del vencimiento todavía es suyo.
  if (pasados <= 0) return 'activo'
  return FASES.find((f) => pasados > f.desde && pasados <= f.hasta)?.id ?? 'libre'
}
