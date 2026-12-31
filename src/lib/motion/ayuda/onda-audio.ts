// El mismo sonido generado por dos equipos. Una encima de la otra, las ondas son
// una sola línea; la lupa enseña dónde se separan y cuánto hubo que ampliar.
//
// Las dos ondas son de mentira: se calculan aquí y no suena nada.

import type { Locale } from '../../../i18n/config'
import { formatNumber } from '../../../i18n/format'
import { taller } from './taller'

/** Valor de la onda en `t` (0 a 1). El segundo equipo redondea distinto. */
export function muestra(equipo: 0 | 1, t: number): number {
  const base = Math.tanh(1.7 * Math.sin(t * Math.PI * 8)) * 0.92
  return equipo ? base + 4e-5 * Math.sin(t * Math.PI * 3 + 0.5) * (0.35 + Math.abs(base)) : base
}

/** La suma que un sitio guarda como huella: el tramo final, sin signo. */
export function resumen(equipo: 0 | 1): number {
  let s = 0
  for (let i = 4500; i < 5000; i++) s += Math.abs(muestra(equipo, i / 5000))
  return s
}

/** Cuántos px de alto mide una unidad arriba; en la lupa mide `AUMENTO` veces más. */
const UNIDAD = 23
const AUMENTO = 36_000
const W = 320
const ALTO = 58
/** Mitad del tramo que abarca la lupa, en fracción de la onda. */
const MEDIO = 0.035

const T = {
  es: { ejemplo: 'Ejemplo: dos equipos inventados', aumento: (n: string) => `Diferencia ampliada ${n} veces`, a: 'Equipo A', b: 'Equipo B', dice: 'Al oído suenan igual. Al sumarlas, el número no es el mismo.' },
  en: { ejemplo: 'Example: two made-up devices', aumento: (n: string) => `Difference magnified ${n} times`, a: 'Device A', b: 'Device B', dice: 'They sound the same. Add them up and the number is not.' },
}

const r1 = (n: number) => Math.round(n * 10) / 10

export function montarOnda(host: HTMLElement, idioma: Locale): () => void {
  const t = T[idioma]
  const tl = taller()
  const arriba = (eq: 0 | 1) =>
    Array.from({ length: 161 }, (_, i) => `${i ? 'L' : 'M'}${i * 2} ${r1(ALTO / 2 + 4 - muestra(eq, i / 160) * UNIDAD)}`).join('')
  const num = (eq: 0 | 1) => formatNumber(resumen(eq), idioma, { minimumFractionDigits: 5, maximumFractionDigits: 5 })

  host.innerHTML = `<div class="ax-onda"><p class="ax-origen">${t.ejemplo}</p>
    <svg viewBox="0 0 ${W} 142" aria-hidden="true" focusable="false">
      <path class="on-b" d="${arriba(1)}"/><path class="on-a" d="${arriba(0)}"/>
      <rect class="on-ventana" y="1" width="${W * MEDIO * 2}" height="${ALTO + 6}" rx="6"/>
      <path class="on-haz"/>
      <rect class="on-lupa" x="1" y="80" width="${W - 2}" height="60" rx="10"/>
      <path class="on-b zoom"/><path class="on-a zoom"/>
    </svg>
    <p class="on-aumento">${t.aumento(formatNumber(AUMENTO, idioma))}</p>
    <dl class="on-sumas"><div class="a"><dt>${t.a}</dt><dd>${num(0)}</dd></div><div class="b"><dt>${t.b}</dt><dd>${num(1)}</dd></div></dl>
    <p class="ax-dice">${t.dice}</p></div>`
  const svg = host.querySelector('svg')!
  const ventana = svg.querySelector<SVGRectElement>('.on-ventana')!
  const haz = svg.querySelector<SVGPathElement>('.on-haz')!
  const zoom = [svg.querySelector<SVGPathElement>('.on-a.zoom')!, svg.querySelector<SVGPathElement>('.on-b.zoom')!]

  let centro = 0.12
  let destino = centro
  let marco = 0
  function pintar() {
    marco = 0
    centro += (destino - centro) * (tl.quieto ? 1 : 0.09)
    const x = (centro - MEDIO) * W
    ventana.setAttribute('x', String(r1(x)))
    haz.setAttribute('d', `M${r1(x)} ${ALTO + 7}L10 80M${r1(x + W * MEDIO * 2)} ${ALTO + 7}L${W - 10} 80`)
    // Dentro de la lupa se dibuja lo que se apartan de su promedio: es la
    // diferencia lo que se amplía, no la onda.
    ;([0, 1] as const).forEach((eq) => {
      let d = ''
      for (let i = 0; i <= 60; i++) {
        const p = centro - MEDIO + (i / 60) * MEDIO * 2
        const aparte = muestra(eq, p) - (muestra(0, p) + muestra(1, p)) / 2
        d += `${i ? 'L' : 'M'}${r1(10 + i * 5)} ${r1(110 - aparte * AUMENTO * UNIDAD)}`
      }
      zoom[eq].setAttribute('d', d)
    })
    if (Math.abs(destino - centro) > 0.0006) pedir()
  }
  const pedir = () => {
    if (!marco && !tl.signal.aborted) marco = requestAnimationFrame(pintar)
  }
  const ir = (p: number) => {
    destino = Math.max(MEDIO, Math.min(1 - MEDIO, p))
    pedir()
  }

  if (tl.quieto) ir(0.32)
  else {
    pintar()
    ;[0.55, 0.86, 0.32].forEach((p, i) => tl.luego(600 + i * 1500, () => ir(p)))
  }
  svg.addEventListener(
    'pointermove',
    (e) => {
      tl.parar()
      const r = svg.getBoundingClientRect()
      ir((e.clientX - r.left) / r.width)
    },
    { signal: tl.signal }
  )
  return () => {
    tl.cerrar()
    cancelAnimationFrame(marco)
  }
}
