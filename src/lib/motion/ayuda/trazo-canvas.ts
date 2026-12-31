// La misma letra dibujada por dos equipos, ampliada hasta ver los cuadritos. A
// simple vista es idéntica; en los bordes, cada equipo suaviza a su manera.
//
// Los dos dibujos son de mentira: se calculan aquí con dos formas de suavizar.

import type { Locale } from '../../../i18n/config'
import { taller } from './taller'

export const COLS = 15
export const FILAS = 17

type P = readonly [number, number]
const aTramo = (x: number, y: number, [ax, ay]: P, [bx, by]: P) => {
  const dx = bx - ax
  const dy = by - ay
  const k = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)))
  return Math.hypot(x - ax - k * dx, y - ay - k * dy)
}

/** Distancia al trazo de una «R»: asta, panza y pata. */
function aLetra(x: number, y: number): number {
  const panza = x >= 7.4 ? Math.abs(Math.hypot(x - 7.4, y - 5.6) - 3) : 99
  return Math.min(
    aTramo(x, y, [3.6, 2.6], [3.6, 14.4]),
    aTramo(x, y, [3.6, 2.6], [7.4, 2.6]),
    aTramo(x, y, [3.6, 8.6], [7.4, 8.6]),
    aTramo(x, y, [7, 8.6], [11, 14.4]),
    panza
  )
}

/** Dos formas de suavizar: cambian el punto de apoyo y la curva de grises. */
const EQUIPOS = [
  { corre: 0, gamma: 1 },
  { corre: 0.16, gamma: 1.22 },
] as const

/** Cuánta tinta lleva cada cuadrito (0 a 255) en ese equipo. */
export function pixeles(equipo: 0 | 1): number[] {
  const { corre, gamma } = EQUIPOS[equipo]
  const N = 4
  return Array.from({ length: COLS * FILAS }, (_, i) => {
    let dentro = 0
    for (let k = 0; k < N * N; k++) {
      const x = (i % COLS) + ((k % N) + 0.5) / N - corre
      const y = Math.floor(i / COLS) + (Math.floor(k / N) + 0.5) / N
      if (aLetra(x, y) < 1.02) dentro++
    }
    return Math.round(255 * (dentro / (N * N)) ** gamma)
  })
}

const T = {
  es: { a: 'Equipo A', b: 'Equipo B', ejemplo: 'Ejemplo: dos equipos inventados', igual: 'iguales', no: 'distintos', dice: (n: number, de: number) => `${n} de ${de} cuadritos no coinciden. Esa diferencia es la huella.` },
  en: { a: 'Device A', b: 'Device B', ejemplo: 'Example: two made-up devices', igual: 'same', no: 'different', dice: (n: number, de: number) => `${n} of ${de} pixels don’t match. That difference is the fingerprint.` },
}

const LADO = 7
const X = [6, 209] as const
const Y = 6

export function montarTrazo(host: HTMLElement, idioma: Locale): () => void {
  const t = T[idioma]
  const tl = taller()
  const px = [pixeles(0), pixeles(1)] as const
  const distintos = px[0].flatMap((v, i) => (v === px[1][i] ? [] : [i]))
  const celda = (i: number, m: 0 | 1) => ({ x: X[m] + (i % COLS) * LADO, y: Y + Math.floor(i / COLS) * LADO })

  host.innerHTML = `<div class="ax-trazo"><p class="ax-origen">${t.ejemplo}</p>
    <svg viewBox="0 0 320 146" aria-hidden="true" focusable="false">
      ${([0, 1] as const)
        .map(
          (m) => `<rect class="tr-marco" x="${X[m] - 3}" y="${Y - 3}" width="${COLS * LADO + 6}" height="${FILAS * LADO + 6}" rx="6"/>
        ${px[m].map((v, i) => (v ? `<rect class="tr-px" x="${celda(i, m).x}" y="${celda(i, m).y}" width="${LADO}" height="${LADO}" fill-opacity="${(v / 255).toFixed(2)}"/>` : '')).join('')}
        <g class="tr-distintos">${distintos.map((i) => `<rect x="${celda(i, m).x + 0.7}" y="${celda(i, m).y + 0.7}" width="${LADO - 1.4}" height="${LADO - 1.4}" rx="1.4"/>`).join('')}</g>
        <rect class="tr-mira" width="${LADO + 4}" height="${LADO + 4}" rx="3"/>
        <text x="${X[m] + (COLS * LADO) / 2}" y="143" text-anchor="middle">${m ? t.b : t.a}</text>`
        )
        .join('')}
      ${([0, 1] as const).map((m) => `<rect class="tr-muestra-fondo" x="${m ? 164 : 126}" y="28" width="30" height="42" rx="7"/><rect class="tr-muestra" x="${m ? 164 : 126}" y="28" width="30" height="42" rx="7"/>`).join('')}
      <text class="tr-valor" x="141" y="86" text-anchor="middle"></text><text class="tr-valor" x="179" y="86" text-anchor="middle"></text>
      <text class="tr-juicio" x="160" y="106" text-anchor="middle"></text>
    </svg>
    <p class="ax-dice">${t.dice(distintos.length, COLS * FILAS)}</p></div>`

  const svg = host.querySelector('svg')!
  const miras = [...svg.querySelectorAll<SVGRectElement>('.tr-mira')]
  const muestras = [...svg.querySelectorAll<SVGRectElement>('.tr-muestra')]
  const valores = [...svg.querySelectorAll<SVGTextElement>('.tr-valor')]
  const juicio = svg.querySelector<SVGTextElement>('.tr-juicio')!

  function mirar(i: number) {
    ;([0, 1] as const).forEach((m) => {
      const { x, y } = celda(i, m)
      miras[m].style.transform = `translate(${x - 2}px, ${y - 2}px)`
      muestras[m].style.fillOpacity = String(px[m][i] / 255)
      valores[m].textContent = String(px[m][i])
    })
    const igual = px[0][i] === px[1][i]
    juicio.textContent = igual ? t.igual : t.no
    svg.toggleAttribute('data-distinto', !igual)
  }

  // Un paseo corto por el borde de la letra, que es donde está la diferencia.
  const paseo = [0.1, 0.3, 0.52, 0.72, 0.9].map((k) => distintos[Math.floor(k * distintos.length)])
  mirar(paseo[tl.quieto ? 2 : 0])
  if (!tl.quieto) paseo.forEach((i, k) => tl.luego(700 + k * 900, () => mirar(i)))
  tl.luego(tl.quieto ? 0 : 700 + paseo.length * 900, () => svg.setAttribute('data-todos', ''))

  svg.addEventListener(
    'pointermove',
    (e) => {
      const r = svg.getBoundingClientRect()
      const x = ((e.clientX - r.left) / r.width) * 320
      const y = ((e.clientY - r.top) / r.height) * 146
      const m = x > 160 ? 1 : 0
      const col = Math.floor((x - X[m]) / LADO)
      const fila = Math.floor((y - Y) / LADO)
      if (col < 0 || col >= COLS || fila < 0 || fila >= FILAS) return
      tl.parar()
      svg.setAttribute('data-todos', '')
      mirar(fila * COLS + col)
    },
    { signal: tl.signal }
  )
  return tl.cerrar
}
