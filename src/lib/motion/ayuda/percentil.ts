// Cien visitas ordenadas por lo que esperaron y una línea que se arrastra. Lee
// `percentile`, la función que alimenta las gráficas; las visitas son inventadas,
// con la forma de siempre: casi todas rápidas y una cola lenta.

import type { Locale } from '../../../i18n/config'
import { percentile } from '../../vitals'
import { taller } from './taller'

export const VISITAS: readonly number[] = Array.from({ length: 100 }, (_, i) => Math.round(620 + i * 9 + 4200 * (i / 99) ** 7))
/** Un percentil redondo cae justo en una visita, y así la línea nunca queda entre dos. */
export const espera = (p: number) => percentile([...VISITAS], p / 100)!

const T = {
  es: { origen: 'Ejemplo: 100 visitas, de la más rápida a la más lenta', dice: (p: number, s: string) => `${p} de cada 100 esperaron ${s} o menos.`, resto: (n: number, s: string) => (n === 0 ? 'Esa es la más lenta de todas.' : `${n === 1 ? 'La que falta esperó' : `Las otras ${n} esperaron`} hasta ${s}.`), mover: 'Mover la línea', num: 'es-CO' },
  en: { origen: 'Example: 100 visits, fastest to slowest', dice: (p: number, s: string) => `${p} out of 100 waited ${s} or less.`, resto: (n: number, s: string) => (n === 0 ? 'That is the slowest one of all.' : `The other ${n === 1 ? 'one' : n} waited up to ${s}.`), mover: 'Move the line', num: 'en-US' },
}

export function montarPercentil(host: HTMLElement, idioma: Locale): () => void {
  const t = T[idioma]
  const tl = taller()
  const seg = (ms: number) => `${(ms / 1000).toLocaleString(t.num, { minimumFractionDigits: 1, maximumFractionDigits: 1 })} s`
  const max = espera(100)
  host.innerHTML = `<div class="ax-percentil"><p class="ax-origen">${t.origen}</p>
    <div class="pc-banco"><div class="pc-barras" aria-hidden="true">${VISITAS.map((v, i) => `<i style="--h:${(v / max) * 100}%;--i:${i}"></i>`).join('')}</div>
    <div class="pc-linea" aria-hidden="true"><b></b></div><input type="range" min="1" max="100" value="1" aria-label="${t.mover}"/></div>
    <p class="ax-dice" aria-live="polite"></p>
    <div class="ax-fichitas" role="group" aria-label="${t.mover}">${[50, 75, 95].map((p) => `<button type="button" data-p="${p}">p${p}</button>`).join('')}</div></div>`
  const banco = host.querySelector<HTMLElement>('.pc-banco')!
  const barras = [...host.querySelectorAll<HTMLElement>('.pc-barras i')]
  const rango = host.querySelector('input')!
  const letrero = host.querySelector('.pc-linea b')!
  const dice = host.querySelector('.ax-dice')!
  let cuadro = 0

  function poner(p: number) {
    rango.value = String(p)
    banco.style.setProperty('--p', String(p))
    barras.forEach((b, i) => b.toggleAttribute('data-dentro', i < p))
    letrero.textContent = seg(espera(p))
    dice.textContent = `${t.dice(p, seg(espera(p)))} ${t.resto(100 - p, seg(max))}`
    rango.setAttribute('aria-valuetext', dice.textContent)
    host.querySelectorAll<HTMLElement>('[data-p]').forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.p) === p)))
  }
  function ir(p: number) {
    cancelAnimationFrame(cuadro)
    if (tl.quieto) return poner(p)
    const desde = Number(rango.value)
    const t0 = performance.now()
    const paso = (ahora: number) => {
      const k = Math.min(1, (ahora - t0) / 700)
      poner(Math.round(desde + (p - desde) * (1 - (1 - k) ** 3)))
      if (k < 1) cuadro = requestAnimationFrame(paso)
    }
    cuadro = requestAnimationFrame(paso)
  }
  poner(1)
  if (tl.quieto) poner(75)
  else {
    tl.luego(600, () => ir(50))
    tl.luego(2300, () => ir(75))
    tl.luego(4300, () => ir(95))
  }
  const op = { signal: tl.signal }
  rango.addEventListener('input', () => {
    tl.parar()
    cancelAnimationFrame(cuadro)
    poner(Number(rango.value))
  }, op)
  host.addEventListener('click', (e) => {
    const b = (e.target as Element).closest<HTMLElement>('[data-p]')
    if (!b) return
    tl.parar()
    ir(Number(b.dataset.p))
  }, op)
  return () => {
    cancelAnimationFrame(cuadro)
    tl.cerrar()
  }
}
