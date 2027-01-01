// Por qué el precio de una propuesta puede ser firme: el rango arranca abierto y
// cada respuesta lo cierra. Las preguntas y las franjas son las reales de Plano
// (src/lib/plano/incertidumbre.ts); aquí no hay pesos ni horas, solo el ancho.

import { franjaDe, preguntasDe } from '../../plano/incertidumbre'
import { alElegir, taller } from './taller'

export const COMPONENTE_CONO = 'tienda'

/** El rango después de cada respuesta, en orden. El primero es el rango entero. */
export function escalones(respuestas: Record<string, number>): [number, number][] {
  const puestas: Record<string, number> = {}
  const out: [number, number][] = [[0, 1]]
  for (const p of preguntasDe(COMPONENTE_CONO)) {
    if (respuestas[p.id] === undefined) break
    puestas[p.id] = respuestas[p.id]
    const [a, b] = franjaDe(COMPONENTE_CONO, puestas)
    out.push([a, b])
  }
  return out
}

export const anchoPct = ([a, b]: readonly [number, number]) => Math.round((b - a) * 100)

const X = [26, 160, 294]
const y = (v: number) => 112 - v * 98

export function montarCono(host: HTMLElement): () => void {
  const tl = taller()
  const preguntas = preguntasDe(COMPONENTE_CONO)
  const respuestas: Record<string, number> = {}
  host.innerHTML = `<div class="ax-cono"><p class="ax-origen">Ejemplo: una tienda en línea</p>
    <svg viewBox="0 0 320 136" aria-hidden="true" focusable="false">
      <path class="co-suelo" d="M26 14V112M160 14V112M294 14V112"/>
      <path class="co-area"/><path class="co-borde"/>
      <g class="co-regla"><path/><circle r="5"/><circle r="5"/></g>
      <text class="co-pct" text-anchor="middle"></text>
      ${['Al empezar', '1 respuesta', '2 respuestas'].map((t, i) => `<text class="co-pie" x="${X[i]}" y="131" text-anchor="${['start', 'middle', 'end'][i]}">${t}</text>`).join('')}
    </svg>
    <p class="ax-dice" aria-live="polite"></p>
    ${preguntas.map((p) => `<div class="co-pregunta"><b>${p.texto}</b><div class="ax-fichitas" role="group" aria-label="${p.texto}">${p.opciones.map((o, i) => `<button type="button" data-p="${p.id}" data-o="${i}" aria-pressed="false">${o.texto}</button>`).join('')}</div></div>`).join('')}</div>`

  const area = host.querySelector('.co-area')!
  const borde = host.querySelector('.co-borde')!
  const regla = host.querySelector('.co-regla')!
  const [arriba, abajo] = regla.querySelectorAll('circle')
  const pct = host.querySelector('.co-pct')!
  const dice = host.querySelector('.ax-dice')!
  // Lo dibujado va siempre con tres columnas: lo que falta por responder repite
  // el último valor, y así el dibujo crece en vez de saltar.
  let visto = [0, 1, 0, 1, 0, 1, 0]
  let cuadro = 0

  const trazar = ([a0, b0, a1, b1, a2, b2, col]: number[]) => {
    const x = X[0] + (X[1] - X[0]) * col
    const en = (v0: number, v1: number, v2: number) => (col <= 1 ? v0 + (v1 - v0) * col : v1 + (v2 - v1) * (col - 1))
    const [a, b] = [en(a0, a1, a2), en(b0, b1, b2)]
    const medio = col > 1 ? `L${X[1]} ${y(b1)}` : ''
    const vuelta = col > 1 ? `L${X[1]} ${y(a1)}` : ''
    borde.setAttribute('d', `M${X[0]} ${y(b0)}${medio}L${x} ${y(b)}M${X[0]} ${y(a0)}${vuelta}L${x} ${y(a)}`)
    area.setAttribute('d', `M${X[0]} ${y(b0)}${medio}L${x} ${y(b)}V${y(a)}${vuelta}L${X[0]} ${y(a0)}Z`)
    regla.querySelector('path')!.setAttribute('d', `M${x} ${y(b)}V${y(a)}`)
    for (const [c, v] of [[arriba, b], [abajo, a]] as const) {
      c.setAttribute('cx', String(x))
      c.setAttribute('cy', String(y(v)))
    }
    const junto = x > 250 ? -28 : 28
    pct.setAttribute('x', String(x + junto))
    pct.setAttribute('y', String((y(a) + y(b)) / 2 + 5))
    pct.textContent = `${Math.round((b - a) * 100)} %`
  }

  function pintar() {
    const e = escalones(respuestas)
    const ultimo = e.length - 1
    const de = (i: number) => e[Math.min(i, ultimo)]
    const meta = [...de(0), ...de(1), ...de(2), ultimo]
    const desde = visto
    visto = meta
    dice.textContent = ultimo === 0 ? 'Sin respuestas, el rango es el más ancho.' : `Con ${ultimo === 1 ? 'una respuesta' : `${ultimo} respuestas`}, queda el ${anchoPct(e[ultimo])} % del rango inicial.`
    host.querySelectorAll<HTMLElement>('[data-p]').forEach((b) => b.setAttribute('aria-pressed', String(respuestas[b.dataset.p!] === Number(b.dataset.o))))
    cancelAnimationFrame(cuadro)
    if (tl.quieto) return trazar(meta)
    const t0 = performance.now()
    const paso = (t: number) => {
      const k = Math.min(1, (t - t0) / 620)
      const s = 1 - (1 - k) ** 3
      trazar(desde.map((v, i) => v + (meta[i] - v) * s))
      if (k < 1) cuadro = requestAnimationFrame(paso)
    }
    cuadro = requestAnimationFrame(paso)
  }

  const responder = (p: string, o: number) => {
    if (respuestas[p] === o) return
    // La segunda sin la primera no se puede dibujar: se da por contestada.
    for (const q of preguntas) {
      if (q.id === p) break
      respuestas[q.id] ??= 0
    }
    respuestas[p] = o
    pintar()
  }
  trazar(visto)
  pintar()
  // Una respuesta sencilla y otra que pide trabajo: el rango cierra por los dos lados.
  if (tl.quieto) preguntas.forEach((p, i) => responder(p.id, i))
  else preguntas.forEach((p, i) => tl.luego(900 + i * 1300, () => responder(p.id, i)))
  host.addEventListener('click', (ev) => {
    const b = (ev.target as Element).closest<HTMLElement>('[data-p]')
    if (!b) return
    tl.parar()
    responder(b.dataset.p!, Number(b.dataset.o))
  }, { signal: tl.signal })
  alElegir(host, '.co-pregunta [data-p]', tl, () => tl.parar())
  return () => {
    cancelAnimationFrame(cuadro)
    tl.cerrar()
  }
}
