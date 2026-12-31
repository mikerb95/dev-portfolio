// Utilidades mínimas de las piezas de Vencimientos. Solo navegador.

export const reducido = () => matchMedia('(prefers-reduced-motion: reduce)').matches

export function nodo<K extends keyof HTMLElementTagNameMap>(etiqueta: K, clase = '', texto?: string): HTMLElementTagNameMap[K] {
  const n = document.createElement(etiqueta)
  if (clase) n.className = clase
  // Siempre textContent: los nombres salen de la base y ninguno es HTML.
  if (texto != null) n.textContent = texto
  return n
}

/** Un ícono a trazo. `d` viene de `iconos.ts`, nunca de un dato. */
export function trazo(d: string, t = 14, ancho = 1.8): SVGSVGElement {
  const ns = 'http://www.w3.org/2000/svg'
  const svg = document.createElementNS(ns, 'svg')
  for (const [k, v] of Object.entries({ width: t, height: t, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': ancho, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true' })) svg.setAttribute(k, String(v))
  const p = document.createElementNS(ns, 'path')
  p.setAttribute('d', d)
  svg.append(p)
  return svg
}

/**
 * Pausa lo que se repite cuando la pieza no se ve. Un panel suele quedarse
 * abierto en otra pestaña todo el día, y ahí una animación solo gasta batería.
 */
export function pausarSiNoSeVe(el: HTMLElement, alCambiar?: (visible: boolean) => void): void {
  let cerca = true
  const aplicar = () => {
    const visible = cerca && !document.hidden
    el.classList.toggle('quieta', !visible)
    alCambiar?.(visible)
  }
  new IntersectionObserver(([e]) => { cerca = !!e?.isIntersecting; aplicar() }, { rootMargin: '80px' }).observe(el)
  document.addEventListener('visibilitychange', aplicar)
}

/** Llama una sola vez, la primera vez que se ve de verdad. */
export function alVerse(el: HTMLElement, fn: () => void, umbral = 0.25): void {
  const io = new IntersectionObserver((es) => {
    if (!es.some((e) => e.isIntersecting)) return
    io.disconnect()
    fn()
  }, { threshold: umbral })
  io.observe(el)
}
