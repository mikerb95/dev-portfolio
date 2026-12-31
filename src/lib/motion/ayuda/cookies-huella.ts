// Se borran las cookies y la huella vuelve a armarse igual, porque no estaba
// guardada en ninguna parte: se calcula de nuevo con lo que el navegador muestra.
//
// La huella es una de las de ejemplo del tablero, dibujada con su misma función.

import type { Locale } from '../../../i18n/config'
import { EJEMPLOS_DEFENSA, LIENZO, YEMA, crestas, parametrosDeId } from '../fingerprint-sala'
import { taller } from './taller'

const ID = EJEMPLOS_DEFENSA[0]

const T = {
  es: {
    cookies: 'Cookies', huella: 'Huella', ejemplo: 'Ejemplo con un equipo inventado', borrar: 'Borrar las cookies', otra: 'Otra vez',
    antes: 'El sitio te conoce por las dos cosas.',
    borrando: 'Cookies borradas. Ahora el sitio vuelve a mirar tu navegador…',
    igual: 'Salió la misma. No había nada que borrar: se calcula cada vez.',
    guardadas: 'guardadas', ninguna: 'ninguna', leyendo: 'leyendo',
  },
  en: {
    cookies: 'Cookies', huella: 'Fingerprint', ejemplo: 'Example with a made-up device', borrar: 'Delete the cookies', otra: 'Again',
    antes: 'The site knows you by both.',
    borrando: 'Cookies deleted. Now the site looks at your browser again…',
    igual: 'Same result. There was nothing to delete: it is computed every time.',
    guardadas: 'stored', ninguna: 'none', leyendo: 'reading',
  },
}

/** Posición, tamaño y hacia dónde se deshace cada galleta. */
const GALLETAS = [
  [46, 52, 17, -26], [84, 40, 13, 14], [70, 80, 15, 30],
] as const

export function montarCookies(host: HTMLElement, idioma: Locale): () => void {
  const t = T[idioma]
  const tl = taller()
  const trazos = crestas(parametrosDeId(ID), { anillos: 11 })
  const uid = `ck-${ID}`
  host.innerHTML = `<div class="ax-cookies" data-fase="antes"><p class="ax-origen">${t.ejemplo}</p>
    <svg viewBox="0 0 320 150" aria-hidden="true" focusable="false">
      <rect class="ck-marco" x="4" y="4" width="120" height="118" rx="13"/><rect class="ck-marco" x="196" y="4" width="120" height="118" rx="13"/>
      ${GALLETAS.map(
        ([x, y, r, giro], i) => `<g class="ck-galleta" style="--i:${i};--giro:${giro}deg"><circle cx="${x}" cy="${y}" r="${r}"/>
        <circle class="chispa" cx="${x - r * 0.35}" cy="${y - r * 0.3}" r="${r * 0.16}"/><circle class="chispa" cx="${x + r * 0.35}" cy="${y - r * 0.1}" r="${r * 0.13}"/><circle class="chispa" cx="${x - r * 0.05}" cy="${y + r * 0.42}" r="${r * 0.15}"/></g>`
      ).join('')}
      <path class="ck-nada" d="M50 63h28"/>
      <clipPath id="${uid}"><ellipse cx="${YEMA.cx}" cy="${YEMA.cy}" rx="${YEMA.rx}" ry="${YEMA.ry}"/></clipPath>
      <svg x="215" y="9" width="82" height="108" viewBox="0 0 ${LIENZO.ancho} ${LIENZO.alto}"><g clip-path="url(#${uid})">${trazos
        .map((d, i) => `<path class="ck-cresta" pathLength="1" style="--i:${i}" d="${d}"/>`)
        .join('')}<line class="ck-lector" x1="-5" x2="105" y1="4" y2="4"/></g></svg>
      <text class="ck-id" x="256" y="141" text-anchor="middle">id ${ID.slice(0, 8)}</text>
      <text x="64" y="141" text-anchor="middle"><tspan>${t.cookies}: </tspan><tspan class="ck-cuantas"></tspan></text>
      <path class="ck-flecha" d="M138 63h44M172 54l10 9-10 9"/>
    </svg>
    <p class="ax-dice" aria-live="polite"></p>
    <button type="button" class="ay-btn ay-btn-suave ck-boton">${t.borrar}</button></div>`

  const raiz = host.querySelector<HTMLElement>('.ax-cookies')!
  const dice = host.querySelector<HTMLElement>('.ax-dice')!
  const cuantas = host.querySelector<SVGTSpanElement>('.ck-cuantas')!
  const boton = host.querySelector<HTMLButtonElement>('.ck-boton')!

  function fase(f: 'antes' | 'borrando' | 'igual') {
    raiz.dataset.fase = f
    dice.textContent = t[f]
    cuantas.textContent = f === 'antes' ? `3 ${t.guardadas}` : t.ninguna
    boton.textContent = f === 'igual' ? t.otra : t.borrar
  }
  function borrar() {
    tl.parar()
    fase('borrando')
    tl.luego(tl.quieto ? 500 : 2600, () => fase('igual'))
  }
  fase('antes')
  if (!tl.quieto) tl.luego(1500, borrar)
  boton.addEventListener(
    'click',
    () => {
      if (raiz.dataset.fase !== 'igual') return borrar()
      tl.parar()
      fase('antes')
      tl.luego(700, borrar)
    },
    { signal: tl.signal }
  )
  return tl.cerrar
}
