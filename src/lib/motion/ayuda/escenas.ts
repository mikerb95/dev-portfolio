// Escenas de la ayuda: cada paso muestra en cuatro segundos lo que pide. El
// cursor de muestra actúa hacia el 36 % y el resultado se queda hasta el final.
//
// Dos reglas que comparten todas:
//   · el estilo base de cada pieza es su estado FINAL, así que sin movimiento
//     (o con movimiento reducido) queda una imagen fija que igual explica;
//   · dan dos vueltas y se detienen. Algo que se mueve sin parar al lado de un
//     texto impide leerlo. Pasar el cursor las repite.
//
// Son decorativas (el texto ya lo dice): van ocultas al lector de pantalla.

import css from '../../../styles/ayuda-escenas.css?inline'
import type { Escena, Explicador } from '../../../data/ayuda/tipos'
import type { Locale } from '../../../i18n/config'
import { ponerEstilos } from '../../ayuda/ui/estilos'
import type { ExplicadorLab } from './lab'
import { montarRoles } from './roles'
import { dibujarVersiones } from './versiones'
import { dibujarViajePago } from './viaje-pago'

ponerEstilos(css)

export type DatosEscena = {
  /** El botón que hay que tocar, tal como se lee en la pantalla. */
  etiqueta?: string
  /** Lo que se escribe solo en la escena `escribir`. */
  ejemplo?: string
  idioma?: Locale
}

export type EscenaMontada = { desmontar: () => void }

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!)
const corto = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s)

/** Cursor que llega desde (dx, dy) y toca justo en (x, y). */
const cursor = (x: number, y: number, dx = 54, dy = 44) =>
  `<circle class="ae-onda" cx="${x}" cy="${y}" r="5"/><g class="ae-cursor" style="--dx:${dx}px;--dy:${dy}px"><path d="M${x} ${y}l13 7.4-5.6 1.5L${x + 4.6} ${y + 14.6}z"/></g>`
const hecho = (x: number, y: number, r = 10) =>
  `<g class="ae-hecho"><circle cx="${x}" cy="${y}" r="${r}"/><path pathLength="1" d="M${x - r * 0.44} ${y + r * 0.05}l${r * 0.32} ${r * 0.34}L${x + r * 0.46} ${y - r * 0.34}"/></g>`
const linea = (x: number, y: number, w: number, i = 0, cls = '') =>
  `<rect class="ae-linea ${cls}" style="--i:${i}" x="${x}" y="${y}" width="${w}" height="5" rx="2.5"/>`
const persona = (x: number, y: number, cls = '') =>
  `<g class="ae-persona ${cls}"><circle class="fondo" cx="${x}" cy="${y}" r="19"/><circle cx="${x}" cy="${y - 4.5}" r="5.4"/><path d="M${x - 9.5} ${y + 11.5}c1-6 5-8.2 9.5-8.2s8.5 2.2 9.5 8.2"/></g>`

// Las crestas de la escena «reconocer»: óvalos abiertos por debajo, como una yema.
const CRESTAS = [26, 20.5, 15, 9.5, 4].map((r) => `M${208 - r} ${68 + r}V${64}a${r} ${r * 1.12} 0 0 1 ${r * 2} 0V${68 + r * 1.1}`)

/** Módulos de un código de mentira: tres esquinas y relleno. */
const QR: readonly (readonly [number, number, number, number])[] = [
  [0, 0, 3, 3], [6, 0, 3, 3], [0, 6, 3, 3],
  [4, 0, 1, 2], [4, 3, 1, 1], [0, 4, 2, 1], [3, 5, 2, 1], [6, 4, 1, 2], [8, 4, 1, 1], [4, 7, 1, 2], [6, 7, 2, 1], [7, 6, 2, 1], [8, 8, 1, 1], [6, 8, 1, 1],
]

const DIBUJOS: Record<Escena, (d: DatosEscena) => string> = {
  // El portal en miniatura: cada parte se enciende cuando pasa la luz.
  panorama: () => `
    <rect class="ae-caja" x="44" y="8" width="232" height="116" rx="12"/>
    <path class="ae-regla" d="M44 32h232"/>
    <g class="ae-parte" style="--i:0"><rect x="56" y="16" width="26" height="8" rx="4"/><rect x="88" y="16" width="26" height="8" rx="4"/><rect x="120" y="16" width="26" height="8" rx="4"/></g>
    <g class="ae-parte" style="--i:1"><rect x="56" y="42" width="62" height="26" rx="6"/><rect x="125" y="42" width="62" height="26" rx="6"/><rect x="194" y="42" width="70" height="26" rx="6"/></g>
    <g class="ae-parte" style="--i:2"><rect x="56" y="76" width="131" height="38" rx="6"/><circle cx="70" cy="95" r="4"/><circle cx="103" cy="95" r="4"/><circle cx="136" cy="95" r="4"/><circle cx="169" cy="95" r="4"/></g>
    <g class="ae-parte" style="--i:3"><rect x="194" y="76" width="70" height="38" rx="6"/><rect x="202" y="84" width="44" height="4" rx="2"/><rect x="202" y="93" width="52" height="4" rx="2"/><rect x="202" y="102" width="34" height="4" rx="2"/></g>
    <g class="ae-parte" style="--i:4"><circle cx="258" cy="20" r="6"/></g>
    <rect class="ae-luz" x="44" y="8" width="58" height="116"/>`,

  tocar: ({ etiqueta, idioma }) => {
    const t = corto(etiqueta ?? (idioma === 'en' ? 'Tap here' : 'Toca aquí'), 22)
    const w = Math.round(30 + t.length * 6.6)
    return `
    <path class="ae-hilo" pathLength="1" d="M${18 + w} 66C${28 + w} 66 194 66 204 66"/>
    <g class="ae-hoja"><rect class="ae-caja" x="204" y="14" width="98" height="104" rx="12"/>
      ${linea(218, 30, 46, 0, 'fuerte')}${linea(218, 48, 70, 1)}${linea(218, 62, 58, 2)}${linea(218, 76, 66, 3)}
      <rect class="ae-acento" x="218" y="94" width="34" height="12" rx="6"/></g>
    <g class="ae-boton"><rect x="18" y="50" width="${w}" height="32" rx="16"/><text x="${18 + w / 2}" y="70.4" text-anchor="middle">${esc(t)}</text></g>
    ${cursor(18 + w * 0.68, 70)}`
  },

  escribir: ({ ejemplo, idioma }) => {
    const t = corto(ejemplo ?? (idioma === 'en' ? 'Type here' : 'Escribe aquí'), 24)
    const w = Math.round(t.length * 7.3)
    return `
    <rect class="ae-caja" x="24" y="22" width="272" height="88" rx="14"/>
    ${linea(42, 38, 52, 0, 'fija')}
    <rect class="ae-campo" x="40" y="54" width="240" height="38" rx="10"/>
    <text class="ae-texto" x="54" y="77.6" textLength="${w}">${esc(t)}</text>
    <rect class="ae-tapa" style="--n:${t.length}" x="53" y="60" width="${w + 3}" height="26"/>
    <rect class="ae-caret" style="--n:${t.length};--w:${w + 3}px" x="${56 + w}" y="63" width="1.8" height="20"/>
    ${hecho(262, 73, 9)}`
  },

  elegir: () => `
    ${[0, 1, 2]
      .map(
        (i) => `<g class="ae-opcion o${i}"><rect class="ae-caja" x="62" y="${13 + i * 37}" width="196" height="31" rx="10"/>
      ${linea(78, 26 + i * 37, [84, 104, 68][i], i, 'fija')}
      <rect class="ae-pista-sw" x="218" y="${20.5 + i * 37}" width="28" height="16" rx="8"/><circle class="ae-bola" cx="${i === 2 ? 226 : 238}" cy="${28.5 + i * 37}" r="5.4"/></g>`
      )
      .join('')}
    ${cursor(234, 69, 40, 48)}`,

  subir: () => `
    <rect class="ae-zona" x="172" y="16" width="124" height="100" rx="14"/>
    <path class="ae-flecha-sube" d="M234 74V48m-9 9l9-9 9 9"/>
    <rect class="ae-riel" x="190" y="98" width="88" height="6" rx="3"/><rect class="ae-relleno" x="190" y="98" width="88" height="6" rx="3"/>
    <path class="ae-huella" d="M30 38a5 5 0 0 1 5-5h24l13 13v43a5 5 0 0 1-5 5H35a5 5 0 0 1-5-5z"/>
    <g class="ae-archivo"><path class="hoja" d="M213 30a5 5 0 0 1 5-5h20l13 13v41a5 5 0 0 1-5 5h-28a5 5 0 0 1-5-5z"/><path class="doblez" d="M238 25v9a4 4 0 0 0 4 4h9"/>${linea(221, 50, 22, 0, 'fija')}${linea(221, 60, 16, 0, 'fija')}</g>
    ${hecho(256, 84, 10)}`,

  leer: () => `
    <rect class="ae-caja" x="44" y="8" width="232" height="116" rx="12"/>
    <rect class="ae-banda" x="50" y="68" width="220" height="25" rx="8"/>
    ${[0, 1, 2, 3]
      .map(
        (i) => `<g class="ae-fila f${i}"><circle cx="66" cy="${27 + i * 26.6}" r="4.4"/>
      ${linea(80, 24.5 + i * 26.6, [74, 96, 82, 60][i], i, 'fija')}${linea(230, 24.5 + i * 26.6, 28, i, 'fija')}</g>`
      )
      .join('')}
    <g class="ae-lupa"><circle cx="206" cy="80.5" r="15"/><path d="M217 91.5l9 9"/></g>`,

  avanzar: () => `
    <path class="ae-via" d="M40 56H280"/>
    <path class="ae-via-luz" pathLength="1" d="M40 56H160"/>
    ${[0, 1, 2, 3, 4]
      .map((i) => `<g class="ae-hito h${i}"><circle cx="${40 + i * 60}" cy="56" r="11"/>${linea(24 + i * 60, 80, 32, i, 'fija')}${linea(28 + i * 60, 91, 24, i, 'fija')}</g>`)
      .join('')}
    <circle class="ae-late" cx="160" cy="56" r="4.4"/>
    ${hecho(40, 56, 11)}${hecho(100, 56, 11)}
    <path class="ae-aviso" d="M220 51v5.4m0 3.6v.2"/>`,

  correo: () => `
    <path class="ae-vuelo" d="M70 74C116 14 204 14 250 74"/>
    <path class="ae-vuelo-luz" pathLength="1" d="M70 74C116 14 204 14 250 74"/>
    ${persona(48, 90)}${persona(272, 90, 'otra')}
    <circle class="ae-llega" cx="272" cy="90" r="19"/>
    <g class="ae-sobre"><g class="ae-sobre-y"><rect x="233" y="48" width="34" height="23" rx="5"/><path d="M235 51.5l15 10.5 15-10.5"/></g></g>
    ${hecho(289, 74, 9)}`,

  avisos: () => `
    <g class="ae-campana"><path d="M92 38c-11 0-18 8-18 19 0 14-6 19-9 23h54c-3-4-9-9-9-23 0-11-7-19-18-19z"/><path class="badajo" d="M86 87a6.4 6.4 0 0 0 12 0"/></g>
    <g class="ae-numero"><circle cx="112" cy="41" r="11"/><text x="112" y="45.2" text-anchor="middle">2</text></g>
    ${[0, 1]
      .map(
        (i) => `<g class="ae-tarjeta t${i}"><rect class="ae-caja" x="164" y="${20 + i * 49}" width="128" height="41" rx="11"/>
      <rect class="sello" x="175" y="${32 + i * 49}" width="22" height="16" rx="4"/><path class="sello-v" d="M177 ${34.5 + i * 49}l9 6.4 9-6.4"/>
      ${linea(207, 33 + i * 49, 70, i, 'fija')}${linea(207, 44 + i * 49, 48, i, 'fija')}</g>`
      )
      .join('')}`,

  descargar: () => `
    <g class="ae-baja"><path class="hoja" d="M134 18a6 6 0 0 1 6-6h28l18 18v52a6 6 0 0 1-6 6h-40a6 6 0 0 1-6-6z"/><path class="doblez" d="M168 12v13a5 5 0 0 0 5 5h13"/>
      <rect class="ae-pdf" x="142" y="38" width="28" height="14" rx="4"/><text x="156" y="48.4" text-anchor="middle">PDF</text>${linea(142, 60, 36, 0, 'fija')}${linea(142, 71, 26, 0, 'fija')}</g>
    <path class="ae-bandeja-fondo" d="M96 86h34l6 11h48l6-11h34v25a8 8 0 0 1-8 8H104a8 8 0 0 1-8-8z"/>
    <path class="ae-bandeja" d="M96 86v25a8 8 0 0 0 8 8h112a8 8 0 0 0 8-8V86M96 86h34l6 11h48l6-11h34"/>
    <g class="ae-flechas"><path d="M78 40v26m-8-8l8 8 8-8"/><path d="M242 40v26m-8-8l8 8 8-8"/></g>
    ${hecho(224, 86, 11)}`,

  // Dos personas unidas al portal; a la segunda se le corta el hilo.
  acceso: () => `
    <path class="ae-cable" d="M72 38C130 38 150 54 204 60"/>
    <path class="ae-cable corta" pathLength="1" d="M72 94C130 94 150 78 204 72"/>
    ${persona(50, 38, 'dentro')}${persona(50, 94, 'fuera')}
    <g class="ae-portal"><rect class="ae-caja" x="206" y="30" width="88" height="72" rx="11"/><path class="ae-regla" d="M206 46h88"/><circle cx="216" cy="38" r="2.4"/><circle cx="224" cy="38" r="2.4"/>${linea(218, 58, 52, 0, 'fija')}${linea(218, 70, 64, 1, 'fija')}${linea(218, 82, 40, 2, 'fija')}</g>
    <g class="ae-corte"><circle cx="138" cy="86" r="10"/><path d="M134 82l8 8m0-8l-8 8"/></g>`,

  // Un celular que enfoca el código del computador; la línea de lectura lo recorre.
  escanear: () => `
    <rect class="ae-caja" x="176" y="12" width="118" height="82" rx="9"/><path class="ae-regla" d="M212 118h46M235 94v24"/>
    <g class="ae-qr">${QR.map(([x, y, w, h]) => `<rect x="${208 + x * 6}" y="${25 + y * 6}" width="${w * 6}" height="${h * 6}"/>`).join('')}</g>
    <path class="ae-visor" d="M200 30v-9h9M261 21h9v9M270 77v9h-9M209 86h-9v-9"/>
    <rect class="ae-lector" x="203" y="50" width="64" height="2.4" rx="1.2"/>
    <path class="ae-hilo" pathLength="1" d="M91 62C130 48 156 52 198 53"/>
    <g class="ae-movil"><rect class="cuerpo" x="36" y="14" width="54" height="104" rx="10"/><path class="ae-regla" d="M56 21h14"/>
      <g class="ae-qr mini">${QR.map(([x, y, w, h]) => `<rect x="${46.5 + x * 3.6}" y="${42 + y * 3.6}" width="${w * 3.6}" height="${h * 3.6}"/>`).join('')}</g></g>
    ${hecho(88, 106, 11)}`,

  // El contador sube cuando el otro aparato hace su parte.
  esperar: () => `
    <rect class="ae-caja" x="190" y="26" width="104" height="80" rx="12"/>
    ${linea(206, 42, 44, 0, 'fija')}
    <g class="ae-cero"><text x="207" y="86">0</text></g><g class="ae-uno"><text x="207" y="86">1</text></g>
    ${[0, 1, 2].map((i) => `<circle class="ae-pulso" style="--i:${i}" cx="${112 + i * 26}" cy="66" r="3.4"/>`).join('')}
    <g class="ae-movil"><rect class="cuerpo" x="34" y="20" width="50" height="92" rx="10"/><path class="ae-regla" d="M52 27h14"/>${linea(44, 48, 30, 0, 'fuerte')}${linea(44, 60, 22, 1)}<rect class="ae-acento" x="44" y="82" width="30" height="12" rx="6"/></g>
    <circle class="ae-llega" cx="216" cy="78" r="20"/>
    ${hecho(276, 88, 9)}`,

  // La huella que llega calza con la guardada: mismo aparato, una visita más.
  reconocer: () => `
    <rect class="ae-caja" x="172" y="20" width="122" height="92" rx="12"/>
    ${CRESTAS.map((d) => `<path class="ae-previa" d="${d}"/>`).join('')}${CRESTAS.map((d, i) => `<path class="ae-cresta" pathLength="1" style="--i:${i}" d="${d}"/>`).join('')}
    <g class="ae-insignia"><rect x="243" y="54" width="40" height="24" rx="12"/><text x="263" y="70.5" text-anchor="middle">+1</text></g>
    ${[0, 1, 2].map((i) => `<circle class="ae-pulso" style="--i:${i}" cx="${106 + i * 22}" cy="66" r="3.4"/>`).join('')}
    <g class="ae-movil"><rect class="cuerpo" x="34" y="20" width="50" height="92" rx="10"/><path class="ae-regla" d="M52 27h14"/>
      <path class="ae-incognito" d="M46 65h26M50 65l3-10h12l3 10"/><circle class="ae-incognito" cx="52.5" cy="73" r="4.5"/><circle class="ae-incognito" cx="65.5" cy="73" r="4.5"/></g>`,

  clave: () => `
    <rect class="ae-campo" x="30" y="34" width="198" height="40" rx="11"/>
    ${Array.from({ length: 10 }, (_, i) => `<circle class="ae-punto" style="--i:${i}" cx="${50 + i * 17}" cy="54" r="4"/>`).join('')}
    ${[0, 1, 2].map((i) => `<rect class="ae-riel" x="${30 + i * 68}" y="86" width="62" height="6" rx="3"/><rect class="ae-fuerza u${i}" x="${30 + i * 68}" y="86" width="62" height="6" rx="3"/>`).join('')}
    <g class="ae-candado"><path class="arco" d="M254 56V47a11 11 0 0 1 22 0v9"/><rect x="247" y="55" width="36" height="29" rx="8"/><path class="ojo" d="M265 66v7"/></g>`,
}

/** El SVG de una escena, sin montarlo: es lo que se prueba. */
export const dibujar = (id: Escena, d: DatosEscena = {}): string =>
  `<svg class="ae ae-${id}" viewBox="0 0 320 132" aria-hidden="true" focusable="false">${DIBUJOS[id](d)}</svg>`

type Montar = (host: HTMLElement, idioma: Locale) => void | (() => void)

/**
 * Los del laboratorio van en su propia descarga: el portal nunca los usa. El
 * hueco reserva su alto con CSS mientras llegan, y si no llegan desaparece: el
 * texto de la ficha explica lo mismo.
 */
const delLab =
  (id: ExplicadorLab): Montar =>
  (host, idioma) => {
    let limpiar: void | (() => void)
    let fin = false
    host.dataset.espera = id
    import('./lab')
      .then((m) => {
        if (fin) return
        delete host.dataset.espera
        limpiar = m.EXPLICADORES_LAB[id](host, idioma)
      })
      .catch(() => host.remove())
    return () => {
      fin = true
      limpiar?.()
    }
  }

const EXPLICADORES: Record<Explicador, Montar> = {
  roles: montarRoles,
  'viaje-pago': (host) => void (host.innerHTML = dibujarViajePago()),
  versiones: (host) => void (host.innerHTML = dibujarVersiones()),
  multitud: delLab('multitud'),
  'trazo-canvas': delLab('trazo-canvas'),
  'onda-audio': delLab('onda-audio'),
  fuentes: delLab('fuentes'),
  'cookies-huella': delLab('cookies-huella'),
  mutante: delLab('mutante'),
  repetido: delLab('repetido'),
}

const esExplicador = (id: Escena | Explicador): id is Explicador => id in EXPLICADORES

/** Pinta la escena en `host`. Pasar el cursor por encima la vuelve a correr. */
export function montarEscena(host: HTMLElement, id: Escena | Explicador, d: DatosEscena = {}): EscenaMontada {
  let limpiar: void | (() => void)
  if (esExplicador(id)) limpiar = EXPLICADORES[id](host, d.idioma ?? 'es')
  else host.innerHTML = dibujar(id, d)

  const repetir = () => {
    const svg = host.querySelector<SVGElement>('svg.ae')
    // A mitad de una vuelta no se reinicia: el salto confunde más de lo que ayuda.
    if (!svg || svg.getAnimations({ subtree: true }).some((a) => a.playState === 'running')) return
    svg.replaceWith(svg.cloneNode(true))
  }
  host.addEventListener('pointerenter', repetir)
  return {
    desmontar() {
      host.removeEventListener('pointerenter', repetir)
      limpiar?.()
    },
  }
}
