// Avance de la ayuda guiada. Vive en el navegador de cada persona: guardarlo en
// Turso costaría escrituras por algo que, si se pierde, solo significa volver a
// ofrecer un recorrido.
//
// Módulo puro.

export type Activa = {
  id: string
  paso: number
  dir: 1 | -1
  /** Última vez que se avanzó (ms). Decide si el recorrido se reabre solo. */
  en: number
}

export type Estado = {
  activa: Activa | null
  /** Recorrido a medias que ya no se reabre solo: se ofrece como «Seguir». */
  pausada: { id: string; paso: number } | null
  hechas: string[]
  /** La tarjeta de bienvenida se cerró a mano. */
  tarjetaOculta: boolean
  /** Terminado con un clic que cambió de página: falta contarlo en la siguiente. */
  reciente: string | null
}

export const VACIO: Estado = { activa: null, pausada: null, hechas: [], tarjetaOculta: false, reciente: null }

/** Pasado esto, un globo que reaparece solo desconcierta más de lo que ayuda. */
export const VIGENCIA_MS = 24 * 60 * 60 * 1000

export const claveEstado = (superficie: string, usuario: string) => `cbm-ayuda:v1:${superficie}:${usuario}`

const texto = (v: unknown): v is string => typeof v === 'string' && v.length > 0 && v.length < 80
const paso = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v) && v >= 0

/** Lo guardado, saneado: cualquier parte sin forma válida se descarta sola. */
export function leerEstado(crudo: string | null | undefined, ahora: number): Estado {
  if (!crudo) return { ...VACIO }
  let v: Record<string, unknown>
  try {
    const leido: unknown = JSON.parse(crudo)
    if (!leido || typeof leido !== 'object') return { ...VACIO }
    v = leido as Record<string, unknown>
  } catch {
    return { ...VACIO }
  }

  const a = v.activa as Partial<Activa> | null | undefined
  const p = v.pausada as { id?: unknown; paso?: unknown } | null | undefined
  let activa: Activa | null =
    a && texto(a.id) && paso(a.paso)
      ? { id: a.id, paso: a.paso, dir: a.dir === -1 ? -1 : 1, en: typeof a.en === 'number' ? a.en : 0 }
      : null
  let pausada = p && texto(p.id) && paso(p.paso) ? { id: p.id, paso: p.paso } : null

  // `en` en el futuro (reloj del equipo cambiado) también caduca: si no, un
  // recorrido abierto con la fecha mal quedaría reabriéndose durante años.
  if (activa && (ahora - activa.en > VIGENCIA_MS || activa.en - ahora > VIGENCIA_MS)) {
    pausada = { id: activa.id, paso: activa.paso }
    activa = null
  }

  return {
    activa,
    pausada,
    hechas: Array.isArray(v.hechas) ? [...new Set(v.hechas.filter(texto))] : [],
    tarjetaOculta: v.tarjetaOculta === true,
    reciente: texto(v.reciente) ? v.reciente : null,
  }
}

export const empezar = (e: Estado, id: string, pasoInicial: number, ahora: number): Estado => ({
  ...e,
  activa: { id, paso: pasoInicial, dir: 1, en: ahora },
  pausada: e.pausada?.id === id ? null : e.pausada,
  reciente: null,
})

export const irAPaso = (e: Estado, pasoNuevo: number, dir: 1 | -1, ahora: number): Estado =>
  e.activa ? { ...e, activa: { ...e.activa, paso: Math.max(0, pasoNuevo), dir, en: ahora } } : e

/** Salir a mitad de camino: se guarda el punto para poder seguir después. */
export const pausar = (e: Estado): Estado =>
  e.activa ? { ...e, activa: null, pausada: { id: e.activa.id, paso: e.activa.paso } } : e

/** Terminar. `navega` marca que la página está cambiando y el cierre va en la próxima. */
export function terminar(e: Estado, navega = false): Estado {
  if (!e.activa) return e
  const { id } = e.activa
  return {
    ...e,
    activa: null,
    pausada: e.pausada?.id === id ? null : e.pausada,
    hechas: e.hechas.includes(id) ? e.hechas : [...e.hechas, id],
    reciente: navega ? id : null,
  }
}
