// Piezas de DOM que comparten el recorrido, las pistas, el mapa y el centro.
// Solo navegador.

import css from '../../../styles/ayuda.css?inline'
// De `routing` y no del índice de i18n: el índice trae los dos diccionarios.
import { delocalizePath, localizedHref } from '../../../i18n/routing'
import type { Pantalla, Recorrido } from '../../../data/ayuda/tipos'
import type { Locale } from '../../../i18n/config'
import { desplazador } from '../../motion/desplazador'
import type { Caja } from '../geometria'
import { ponerEstilos } from './estilos'

ponerEstilos(css)

/** La ruta como la nombran los datos de la ayuda: sin idioma ni barra al final. */
export const rutaAqui = () => delocalizePath(location.pathname).replace(/\/+$/, '') || '/'

/** Dedo y pantalla angosta: un portátil táctil sigue siendo un computador. */
export const pantalla = (): Pantalla => (window.matchMedia('(pointer: coarse)').matches && window.innerWidth < 900 ? 'celular' : 'computador')

export const reducido = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

export const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)

/** Diálogos de la propia ayuda: no cuentan como "un panel abierto encima". */
const PROPIOS = '.ay-centro, .ay-mapa'

/** El `<dialog>` modal de la página que está encima de todo, si hay. */
export function dialogoAbierto(): HTMLDialogElement | null {
  const abiertos = [...document.querySelectorAll<HTMLDialogElement>('dialog[open]')].filter((d) => !d.matches(PROPIOS))
  return abiertos.at(-1) ?? null
}

const conPopover = typeof HTMLElement !== 'undefined' && 'showPopover' in HTMLElement.prototype

const abierto = (el: HTMLElement) => {
  try {
    return el.matches(':popover-open')
  } catch {
    return false
  }
}

/**
 * Pone `el` por encima de todo, incluido un `<dialog>` modal. Un modal vuelve
 * inerte lo que queda fuera de él, sin importar el `z-index`: la única forma de
 * verse y poder tocarse es vivir dentro. Mover un popover lo cierra, así que
 * hay que reabrirlo cada vez.
 */
export function encima(el: HTMLElement): boolean {
  const casa = dialogoAbierto() ?? document.body
  let movido = false
  if (el.parentElement !== casa) {
    casa.append(el)
    movido = true
  }
  if (!conPopover) {
    // Sin la API se pierde estar encima de todo, no la ayuda.
    el.classList.add('ay-sin-popover')
    return movido
  }
  if (!abierto(el)) el.showPopover()
  return movido
}

export function ocultar(el: HTMLElement): void {
  if (conPopover && abierto(el)) el.hidePopover()
  el.remove()
}

/**
 * Al cerrar una ventana propia, el navegador ya devuelve el foco a quien lo tenía.
 * Esto cubre cuando no lo tenía nadie. El aviso de cierre llega tarde si el equipo
 * está ocupado, y para entonces la persona pudo seguir con el tabulador: si el foco
 * ya está en otra parte, se queda ahí.
 */
export function devolverFoco(origen: HTMLElement | null): void {
  const a = document.activeElement
  if (!a || a === document.body) origen?.focus({ preventScroll: true })
}

/** Avisa cuando se abre o se cierra cualquier `<dialog>` de la página. */
export function alCambiarDialogo(fn: () => void): () => void {
  const mo = new MutationObserver((cambios) => {
    if (cambios.some((c) => c.target instanceof HTMLDialogElement && !c.target.matches(PROPIOS))) fn()
  })
  mo.observe(document.body, { subtree: true, attributes: true, attributeFilter: ['open'] })
  return () => mo.disconnect()
}

/** Dirección de un enlace de la ayuda: las de afuera se dejan como están. */
export const destino = (href: string, idioma: Locale) => (/^https?:/.test(href) ? href : localizedHref(href, idioma))

/** ¿Tiene sentido ofrecerlo en esta pantalla, tal como está ahora? */
export const ofrecible = (r: Pick<Recorrido, 'si'>) => !r.si || !!visible(r.si)

/** El primer elemento del selector que se ve de verdad. */
export function visible(selector: string | undefined): HTMLElement | null {
  if (!selector) return null
  for (const el of document.querySelectorAll<HTMLElement>(selector)) {
    const r = el.getBoundingClientRect()
    if (r.width > 0 && r.height > 0) return el
  }
  return null
}

export function caja(el: Element, margen = 0): Caja {
  const r = el.getBoundingClientRect()
  return { left: r.left - margen, top: r.top - margen, width: r.width + margen * 2, height: r.height + margen * 2 }
}

/**
 * La barra que se queda arriba: la que la página marque o el primer `header`
 * pegado. Uno que se va con el scroll es contenido, y contarlo como barra
 * empujaba cada paso al borde de abajo de la pantalla.
 */
const barra = () =>
  [...document.querySelectorAll('[data-ayuda-barra], header')].find((b) => ['fixed', 'sticky'].includes(getComputedStyle(b).position)) ?? null
export const enCabecera = (el: Element) => !!barra()?.contains(el)

/** Hasta dónde llega lo que queda fijo arriba, para no llevar nada debajo de eso. */
export const cabecera = () => {
  const b = barra()
  if (!b) return 0
  const r = b.getBoundingClientRect()
  // En las páginas públicas la barra flota separada del borde.
  return getComputedStyle(b).position === 'fixed' ? r.bottom : r.height
}

/**
 * Trae `el` a la vista. En celular va arriba, porque la mitad de abajo es de la
 * hoja de ayuda; en pantalla grande, al centro. Si ya se ve bien, no se mueve.
 */
export function traer(el: HTMLElement): void {
  const r = el.getBoundingClientRect()
  const vh = window.innerHeight
  const angosto = window.innerWidth < 640
  const techo = cabecera() + 16
  const piso = angosto ? vh * 0.46 : vh - 60
  const alto = Math.min(r.height, piso - techo)
  if (r.top >= techo - 4 && r.top + alto <= piso) return
  // Algo pegado arriba (el menú, la campana) siempre está a la vista.
  if (enCabecera(el)) return
  const arriba = angosto || r.height > vh * 0.6
  const lenis = desplazador()
  if (lenis) {
    const y = window.scrollY + r.top - (arriba ? techo + 8 : (vh - r.height) / 2)
    lenis.scrollTo(Math.max(0, y), { duration: 0.9 })
    return
  }
  const previo = el.style.scrollMarginTop
  el.style.scrollMarginTop = `${techo + 8}px`
  el.scrollIntoView({
    block: arriba ? 'start' : 'center',
    behavior: reducido() ? 'auto' : 'smooth',
  })
  el.style.scrollMarginTop = previo
}

export const icono = {
  cerrar: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  ir: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
  hecho: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  buscar: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg>',
  celular: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="7" y="2.5" width="10" height="19" rx="2.4"/><path d="M11 18.3h2"/></svg>',
  computador: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="12" rx="2"/><path d="M9 20h6M12 16v4"/></svg>',
  mapa: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/><path d="M3.5 9.5h17M10 9.5v10"/></svg>',
}
