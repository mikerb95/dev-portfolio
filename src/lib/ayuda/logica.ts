// Decisiones de la ayuda guiada, sin DOM: dónde está la persona, qué paso le
// toca, qué le falta para llegar y qué recorridos le sirven.
//
// Parte de la skill `guia-panel`. Lo que cambia aquí: rutas con id, pasos que
// avanzan por lo que pasa en la página y pantallas que se miran sin guardar.
//
// Módulo puro.

import type { ContextoAyuda, Pantalla, Paso, Recorrido, RolAyuda, Zona } from '../../data/ayuda/tipos'

/**
 * Dónde está la persona: la ruta, el panel que tenga abierto encima y los que
 * están abiertos sin tapar nada (una pestaña, un formulario en la misma página).
 */
export type Lugar = { pagina: string; panel: string | null; sueltos?: readonly string[] }

/** `/portal/facturas/[id]` casa con `/portal/facturas/2`, no con `/portal/facturas`. */
export function casaRuta(patron: string, ruta: string): boolean {
  if (patron === ruta) return true
  if (!patron.includes('[')) return false
  const p = patron.split('/')
  const r = ruta.split('/')
  return p.length === r.length && p.every((s, i) => (s.startsWith('[') ? r[i] !== '' : s === r[i]))
}

/** Un panel suelto cuenta como abierto solo si nada lo está tapando. */
const panelPuesto = (panel: string | null, l: Lugar): boolean =>
  panel === l.panel || (l.panel === null && panel !== null && !!l.sueltos?.includes(panel))

export const enLugar = (paso: Paso, l: Lugar): boolean =>
  casaRuta(paso.pagina, l.pagina) && panelPuesto(paso.panel ?? null, l)

const clave = (p: Paso) => `${p.pagina}|${p.panel ?? ''}`

/** Por dónde se empieza: el primer paso del lugar donde la persona ya está. */
export function pasoInicial(r: Recorrido, l: Lugar): number {
  if (r.entero) return 0
  const i = r.pasos.findIndex((p) => enLugar(p, l))
  // Entrar por el medio solo tiene sentido si lo anterior era llegar hasta ahí.
  return i < 0 ? 0 : i
}

/**
 * El paso que toca mostrar. Si la persona ya llegó al lugar de un paso posterior
 * (tocó el botón y se abrió el panel), el recorrido avanza solo. Puede saltarse
 * lo que quedaba en el lugar de antes, nunca un lugar intermedio. Y si sigue
 * donde estaba el paso anterior, espera: tocó «Siguiente» sin abrir el panel.
 */
export function resolverPaso(r: Recorrido, i: number, l: Lugar): number {
  const actual = r.pasos[i]
  if (!actual || enLugar(actual, l)) return i
  const anterior = i > 0 ? clave(r.pasos[i - 1]) : null
  for (let k = i + 1; k < r.pasos.length; k++) {
    if (enLugar(r.pasos[k], l)) return clave(r.pasos[k]) === anterior ? i : k
    if (clave(r.pasos[k]) !== clave(actual)) break
  }
  return i
}

/** Qué falta para llegar al paso, en el orden en que «Llévame» lo resuelve. */
export type Falta =
  | { que: 'cerrar' }
  | { que: 'pagina'; href: string }
  /** Está en la lista de la que sale el detalle: hay que tocar uno. */
  | { que: 'entrar' }
  | { que: 'abrir' }

export function queFalta(paso: Paso, l: Lugar): Falta | null {
  if (!casaRuta(paso.pagina, l.pagina)) {
    if (!paso.pagina.includes('[')) return { que: 'pagina', href: paso.pagina }
    const desde = paso.desde ?? '/'
    return l.pagina === desde ? { que: 'entrar' } : { que: 'pagina', href: desde }
  }
  const panel = paso.panel ?? null
  if (l.panel && l.panel !== panel) return { que: 'cerrar' }
  if (!panelPuesto(panel, l)) return { que: 'abrir' }
  return null
}

const incluye = (roles: readonly RolAyuda[] | undefined, rol: RolAyuda) => !roles || roles.includes(rol)

/**
 * Los recorridos de este contexto, con sus pasos ya adaptados. No es un control
 * de acceso (eso lo hace el servidor en cada endpoint): evita ofrecerle a
 * alguien un camino que termina en una puerta cerrada.
 */
export function recorridosPara(todos: readonly Recorrido[], c: ContextoAyuda): Recorrido[] {
  return todos
    .filter((r) => incluye(r.roles, c.rol))
    .map((r) => ({
      ...r,
      pasos: r.pasos
        .filter((p) => incluye(p.roles, c.rol))
        .map((p) => (c.soloLectura && p.escribe && p.enLectura ? { ...p, texto: p.enLectura, avanza: undefined } : p)),
    }))
    .filter((r) => r.pasos.length > 0)
}

export const recorridosDeAqui = (rs: readonly Recorrido[], l: Lugar): Recorrido[] =>
  rs.filter((r) => (r.entero ? r.pasos.slice(0, 1) : r.pasos).some((p) => casaRuta(p.pagina, l.pagina)))

/** El que conviene hacer ahora: el primero sin hacer, en el orden en que se aprenden. */
export const sugerido = (rs: readonly Recorrido[], hechas: readonly string[], pantalla?: Pantalla): Recorrido | null =>
  rs.find((r) => !hechas.includes(r.id) && (!r.en || !pantalla || r.en === pantalla)) ?? null

export const zonasDe = (zonas: readonly Zona[], ruta: string, rol: RolAyuda): Zona[] =>
  zonas.filter((z) => casaRuta(z.pagina, ruta) && incluye(z.roles, rol))

/**
 * El botón que hay que tocar: el texto entre «» que sigue a «Toca» o abre la
 * frase. No toda cita es un botón: «Al día» es un estado, y dibujarlo como tecla
 * mandaría a buscar algo que no se puede tocar.
 */
export const CITA_BOTON = /(^|\btoca |\btocarías |\btap |\bclick )[«“]([^»”]{1,40})[»”]/i

export function etiquetaBoton(texto: string): string | undefined {
  return texto.match(CITA_BOTON)?.[2]
}

/** La cifra que se lee en un contador, o 0 si todavía no hay ninguna. */
export const cifra = (texto: string | null | undefined): number => Number(texto?.replace(/\D/g, '') || 0)

const plano = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()

/** ¿Están todas las palabras de la búsqueda en el texto? Sin tildes ni mayúsculas. */
export function coincide(consulta: string, ...textos: string[]): boolean {
  const palabras = plano(consulta).split(/\s+/).filter(Boolean)
  const pajar = plano(textos.join(' '))
  return palabras.every((p) => pajar.includes(p))
}
