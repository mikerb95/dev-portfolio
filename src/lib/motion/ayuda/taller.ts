// Lo que comparten los explicadores que se tocan: relojes y oyentes que mueren
// con la ficha, y un lienzo nítido. Solo navegador.

export type Taller = {
  signal: AbortSignal
  quieto: boolean
  /** Como `setTimeout`, pero no sobrevive a la ficha. */
  luego: (ms: number, fn: () => void) => void
  /** Olvida lo que estaba programado: la persona tomó el control. */
  parar: () => void
  cerrar: () => void
}

export function taller(): Taller {
  const ctl = new AbortController()
  const relojes = new Set<number>()
  const parar = () => {
    relojes.forEach((r) => window.clearTimeout(r))
    relojes.clear()
  }
  ctl.signal.addEventListener('abort', parar)
  return {
    signal: ctl.signal,
    quieto: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    luego: (ms, fn) => {
      const r = window.setTimeout(() => {
        relojes.delete(r)
        fn()
      }, ms)
      relojes.add(r)
    },
    parar,
    cerrar: () => ctl.abort(),
  }
}

/** Ajusta el lienzo a su caja y a la densidad de la pantalla. */
export function lienzo(c: HTMLCanvasElement): { g: CanvasRenderingContext2D; w: number; h: number } | null {
  const g = c.getContext('2d')
  const { width: w, height: h } = c.getBoundingClientRect()
  if (!g || w < 1 || h < 1) return null
  const d = Math.min(2, window.devicePixelRatio || 1)
  c.width = Math.round(w * d)
  c.height = Math.round(h * d)
  g.setTransform(d, 0, 0, d, 0, 0)
  return { g, w, h }
}

/** Pasar el cursor, llegar con el teclado o tocar un botón del grupo es elegirlo. */
export function alElegir(host: HTMLElement, selector: string, t: Taller, fn: (b: HTMLElement) => void): void {
  for (const ev of ['pointerover', 'focusin', 'click']) {
    host.addEventListener(
      ev,
      (e) => {
        const b = (e.target as Element).closest<HTMLElement>(selector)
        // El dedo "pasa por encima" justo antes de tocar: con el toque basta.
        if (b && !(e instanceof PointerEvent && ev === 'pointerover' && e.pointerType !== 'mouse')) fn(b)
      },
      { signal: t.signal }
    )
  }
}
