// Piezas de DOM que comparten el recorrido, las pistas, el mapa y el centro.
// Solo navegador.

import css from '../../../styles/ayuda.css?inline'
import type { Caja } from '../geometria'
import { ponerEstilos } from './estilos'

ponerEstilos(css)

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

/** Avisa cuando se abre o se cierra cualquier `<dialog>` de la página. */
export function alCambiarDialogo(fn: () => void): () => void {
  const mo = new MutationObserver((cambios) => {
    if (cambios.some((c) => c.target instanceof HTMLDialogElement && !c.target.matches(PROPIOS))) fn()
  })
  mo.observe(document.body, { subtree: true, attributes: true, attributeFilter: ['open'] })
  return () => mo.disconnect()
}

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

/** Alto de lo que quede fijo arriba (la cabecera), para no llevar nada debajo de ella. */
export const cabecera = () => document.querySelector('header')?.getBoundingClientRect().height ?? 0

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
  if (el.closest('header')) return
  const previo = el.style.scrollMarginTop
  el.style.scrollMarginTop = `${techo + 8}px`
  el.scrollIntoView({
    block: angosto || r.height > vh * 0.6 ? 'start' : 'center',
    behavior: reducido() ? 'auto' : 'smooth',
  })
  el.style.scrollMarginTop = previo
}

export const icono = {
  cerrar: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  ir: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
  hecho: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  buscar: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg>',
  mapa: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/><path d="M3.5 9.5h17M10 9.5v10"/></svg>',
}
