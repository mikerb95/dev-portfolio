// Las escenas de las fichas: qué es cada cosa y qué le pasa, en movimiento.
// Solo navegador; se carga al abrir la primera ficha.
//
// Cada una es un SVG que quieto ya se entiende (así se ve con movimiento
// reducido) más una lista de animaciones que comparten un mismo reloj. Los
// textos con datos de la persona entran después, con textContent.

import { ICONO, ICONO_TIPO } from '../iconos'
import type { Estado, Tipo } from '../tipos'
import { reducido } from './dom'

export type DatosEscena = {
  tipo?: Tipo
  estado?: Estado
  auto?: boolean
  salud?: 'bien' | 'lento' | 'caido' | 'pausado' | null
  cobertura?: 'cubierto' | 'a-medias' | 'ciego' | 'pausado' | 'no-aplica'
  /** Umbral que se explica, en días. */
  umbral?: number
  /** Textos que se escriben dentro del dibujo, por su `data-t`. */
  textos?: Record<string, string>
}

type Paso = [instante: number, fotograma: Keyframe]
type Animacion = { a: string; pasos: Paso[]; ms?: number }
type Escena = { svg: string; ms: number; anima: Animacion[] }

const EMBER = 'rgb(var(--rgb-ember-linea))'
const AMBAR = 'rgb(var(--rgb-ambar-linea))'
const LIMA = 'rgb(var(--rgb-lima-linea))'
const NEUTRO = 'rgb(var(--rgb-luz) / .34)'
/** El trazo del ícono cuando el disco queda lleno: encima de un acento, tinta oscura. */
const TINTA = 'var(--color-ink-100)'
const SOBRE = 'var(--sobre-acento)'
const seLlena = (t: number): Animacion => ({ a: 'icono', pasos: [[0, { stroke: TINTA }], [t, { stroke: TINTA }], [t + 0.04, { stroke: SOBRE }], [1, { stroke: SOBRE }]] })

// ── Piezas ───────────────────────────────────────────────────────────────
/** Grupo animable. La posición va en un grupo de afuera: el de adentro se mueve. */
const G = (a: string, dentro: string, x = 0, y = 0, extra = '') => `<g transform="translate(${x} ${y})"><g data-a="${a}" ${extra}>${dentro}</g></g>`
const ico = (d: string, x: number, y: number, t = 16, clase = 'l') => `<g transform="translate(${x - t / 2} ${y - t / 2}) scale(${t / 24})"><path class="${clase}" d="${d}" vector-effect="non-scaling-stroke"/></g>`
const T = (id: string, x: number, y: number, texto = '', clase = 'x', ancla = 'middle') => `<text class="${clase}" x="${x}" y="${y}" text-anchor="${ancla}"${id ? ` data-t="${id}"` : ''}>${texto}</text>`
const ventana = (w: number, h: number, dentro = '') =>
  `<rect class="s" width="${w}" height="${h}" rx="6"/><rect class="f l" width="${w}" height="${h}" rx="6"/><path class="l t2" d="M0 11h${w}"/><circle class="t" cx="7" cy="5.5" r="1.5"/><circle class="t" cx="12.5" cy="5.5" r="1.5"/><circle class="t" cx="18" cy="5.5" r="1.5"/>${dentro}`
/** Contenido de una página que está viva: una imagen, dos renglones y un botón. */
const pagina = (w: number) => `<rect class="h c" x="7" y="17" width="${w * 0.36}" height="24" rx="3"/><path class="l t2" d="M${w * 0.48 + 5} 21h${w * 0.34} M${w * 0.48 + 5} 28h${w * 0.26}"/><rect class="p c" x="${w * 0.48 + 5}" y="34" width="${w * 0.24}" height="7" rx="3.5"/>`
const servidor = `<rect class="s" x="-16" y="-21" width="32" height="42" rx="5"/><rect class="f l" x="-16" y="-21" width="32" height="42" rx="5"/><path class="l t2" d="M-16 -7h32 M-16 7h32 M-8 -14h9 M-8 0h9 M-8 14h9"/>`
const leds = [-14, 0, 14].map((y, i) => `<circle data-a="led${i}" class="p v" cx="10" cy="${y}" r="2"/>`).join('')
const persona = `<circle class="f l" cx="0" cy="-8" r="7"/><path class="f l" d="M-12 13c0-8 5-12 12-12s12 4 12 12"/>`
const celular = (dentro = '') =>
  `<rect class="s" x="-21" y="-39" width="42" height="78" rx="8"/><rect class="f l" x="-21" y="-39" width="42" height="78" rx="8"/><path class="l t2" d="M-6 -33h12"/>${dentro}`
const aviso = (clase: string) => `<rect class="h ${clase}" x="-16" y="-7" width="32" height="15" rx="4"/><circle class="p ${clase}" cx="-10.5" cy="0.5" r="2.2"/><path class="l t2" d="M-5 -1.5h16 M-5 3h10"/>`
/** La misma marca del Horizonte: silueta, anillo y punto en órbita si es automática. */
const marca = (tipo: Tipo, auto = false) =>
  `<circle class="s" r="15"/><circle data-a="disco" class="h n" r="12"/><circle class="l t2" r="14.5"/><circle data-a="anillo" class="l" r="14.5" pathLength="100" stroke-dasharray="100 100" transform="rotate(-90)" style="stroke-width:2.4"/><g data-a="icono" class="l i" style="stroke-width:1.5">${ico(ICONO_TIPO[tipo], 0, 0, 14, 'hereda')}</g>${auto ? '<g data-a="orbita"><circle r="17" fill="none"/><circle class="p v" cx="0" cy="-17" r="2.6"/></g>' : ''}`
const bien = (x = 0, y = 0, r = 8) => `<circle class="s" cx="${x}" cy="${y}" r="${r}"/><circle class="h v" cx="${x}" cy="${y}" r="${r}"/>${ico(ICONO.bien, x, y, r * 1.35, 'l v g')}`
const mal = (x = 0, y = 0, r = 8) => `<circle class="s" cx="${x}" cy="${y}" r="${r}"/><circle class="h r" cx="${x}" cy="${y}" r="${r}"/>${ico(ICONO.mal, x, y, r * 1.2, 'l r g')}`
const moneda = `<circle class="s" r="8"/><circle class="h a" r="8"/><circle class="l a" r="8"/><path class="l a" d="M0 -4.2v8.4 M2.6 -2.2c-1-1.6-5-1.4-5 .4 0 2 5 1.4 5 3.6 0 1.9-4 2-5.2.3"/>`
const rayado = '<pattern id="ez-raya" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)"><path d="M0 0v6" class="l r" style="stroke-width:1.6;opacity:.45"/></pattern>'

const ver = (opacity: number): Keyframe => ({ opacity })
const mueve = (x: number, y = 0, mas = ''): Keyframe => ({ transform: `translate(${x}px, ${y}px) ${mas}` })

// ── Escenas ──────────────────────────────────────────────────────────────

/** La dirección lleva al sitio mientras alguien pague. */
function dominio({ estado, auto }: DatosEscena): Escena {
  const vencido = estado === 'overdue'
  const svg = `
    <path data-a="izq" class="l c" d="M134 52h24"/><path data-a="der" class="l c" d="M168 52h24"/><path data-a="union" class="l c" d="M156 52h14"/>
    ${[0, 1, 2].map((i) => `<circle data-a="dato${i}" class="p c" cx="${140 + i * 18}" cy="52" r="2.4"/>`).join('')}
    <rect class="s" x="12" y="41" width="122" height="22" rx="11"/><rect class="f l" x="12" y="41" width="122" height="22" rx="11"/>
    ${ico(ICONO_TIPO.dominio, 25, 52, 12, 'l c')}${T('nombre', 37, 55.5, 'tusitio.com', 'x k', 'start')}
    ${G('ventana', ventana(92, 62, pagina(92)), 192, 21)}
    ${G('apagon', `<rect class="s" x="1" y="12" width="90" height="49" rx="4"/>${mal(46, 36, 10)}`, 192, 21, 'opacity="0"')}
    ${G('fecha', `<rect class="s" x="-27" y="-9" width="54" height="18" rx="9"/><rect data-a="fechaf" class="h ${auto && !vencido ? 'v' : 'r'}" x="-27" y="-9" width="54" height="18" rx="9"/>${T('fecha', 0, 3.4, '', 'x k')}`, 163, 28)}
    ${auto && !vencido ? G('moneda', moneda, 163, 52, 'opacity="0"') + G('mas', T('', 0, 0, '+1 año', 'x v'), 163, 82, 'opacity="0"') : G('chispa', '<path class="l r g" d="M0 -9v5 M0 9v-5 M-9 0h5 M9 0h-5 M-6 -6l3 3 M6 6l-3-3 M-6 6l3-3 M6 -6l-3 3"/>', 163, 52, 'opacity="0"')}`
  const flujo: Animacion[] = [0, 1, 2].map((i) => ({ a: `dato${i}`, ms: 1400, pasos: [[0, { ...mueve(-2 - i * 18), opacity: 0 }], [0.1 + i * 0.12, ver(1)], [0.9, ver(1)], [1, { ...mueve(50 - i * 18), opacity: 0 }]] }))
  if (auto && !vencido)
    return {
      svg, ms: 5200,
      anima: [
        ...flujo,
        { a: 'moneda', pasos: [[0, { ...mueve(0, -46), opacity: 0 }], [0.3, { ...mueve(0, -46), opacity: 0 }], [0.36, ver(1)], [0.46, mueve(0, 0)], [0.5, mueve(0, 0, 'scale(1.35)')], [0.58, { ...mueve(0, 0, 'scale(.2)'), opacity: 0 }], [1, { opacity: 0 }]] },
        { a: 'fecha', pasos: [[0, mueve(0)], [0.46, mueve(0)], [0.52, mueve(0, -5)], [0.6, mueve(0)], [1, mueve(0)]] },
        { a: 'mas', pasos: [[0, { ...mueve(0, 6), opacity: 0 }], [0.48, { ...mueve(0, 6), opacity: 0 }], [0.56, { ...mueve(0), opacity: 1 }], [0.88, ver(1)], [0.96, { ...mueve(0, -4), opacity: 0 }], [1, ver(0)]] },
      ],
    }
  const corte = vencido ? 0.12 : 0.46
  return {
    svg, ms: 5200,
    anima: [
      ...flujo.map((f) => ({ ...f })),
      { a: 'fecha', pasos: [[0, mueve(0)], [corte - 0.08, mueve(0)], [corte - 0.05, mueve(-2.5)], [corte - 0.02, mueve(2.5)], [corte, mueve(0)], [1, mueve(0)]] },
      { a: 'union', pasos: [[0, ver(1)], [corte, ver(1)], [corte + 0.01, ver(0)], [0.92, ver(0)], [0.95, ver(1)], [1, ver(1)]] },
      { a: 'izq', pasos: [[0, { ...mueve(0), stroke: 'rgb(var(--rgb-cian-linea))' }], [corte, mueve(0)], [corte + 0.06, { ...mueve(-3, 4, 'rotate(12deg)'), stroke: NEUTRO }], [0.9, { ...mueve(-3, 4, 'rotate(12deg)'), stroke: NEUTRO }], [0.96, { ...mueve(0), stroke: 'rgb(var(--rgb-cian-linea))' }], [1, mueve(0)]] },
      { a: 'der', pasos: [[0, { ...mueve(0), stroke: 'rgb(var(--rgb-cian-linea))' }], [corte, mueve(0)], [corte + 0.06, { ...mueve(3, 4, 'rotate(-12deg)'), stroke: NEUTRO }], [0.9, { ...mueve(3, 4, 'rotate(-12deg)'), stroke: NEUTRO }], [0.96, { ...mueve(0), stroke: 'rgb(var(--rgb-cian-linea))' }], [1, mueve(0)]] },
      { a: 'chispa', pasos: [[0, { opacity: 0, transform: 'scale(.3)' }], [corte, { opacity: 0, transform: 'scale(.3)' }], [corte + 0.03, { opacity: 1, transform: 'scale(1)' }], [corte + 0.12, { opacity: 0, transform: 'scale(1.5) rotate(30deg)' }], [1, ver(0)]] },
      { a: 'apagon', pasos: [[0, ver(0)], [corte + 0.05, ver(0)], [corte + 0.07, ver(0.9)], [corte + 0.09, ver(0.2)], [corte + 0.12, ver(1)], [0.92, ver(1)], [0.97, ver(0)], [1, ver(0)]] },
      ...[0, 1, 2].map((i) => ({ a: `dato${i}`, pasos: [[0, { visibility: 'visible' }], [corte, { visibility: 'visible' }], [corte + 0.001, { visibility: 'hidden' }], [0.95, { visibility: 'hidden' }], [0.951, { visibility: 'visible' }], [1, { visibility: 'visible' }]] as Paso[] })),
    ],
  }
}

/** Un túnel con candado: lo que pasa por dentro no se puede leer. */
function certificado({ estado }: DatosEscena): Escena {
  const falla = estado !== 'ok'
  const candado = (clase: string, a: string) => `<rect class="s" x="-13" y="-6" width="26" height="21" rx="5"/><path data-a="${a}" class="l ${clase} g" d="M-7.5 -6v-5a7.5 7.5 0 0 1 15 0v5"/><rect data-a="${a}f" class="h ${clase}" x="-13" y="-6" width="26" height="21" rx="5"/><rect data-a="${a}b" class="l ${clase} g" x="-13" y="-6" width="26" height="21" rx="5"/><path data-a="${a}o" class="l ${clase} g" d="M0 2v5"/>`
  const svg = `
    <rect data-a="tunel" class="h v" x="58" y="38" width="180" height="28" rx="14"/><path data-a="pared" class="l v" d="M64 38h168 M64 66h168"/>
    ${G('claro', T('', 0, 0, 'hola', 'x k'), 84, 55.5)}${G('cifrado', T('', 0, 0, 'x7#q', 'x v'), 196, 55.5)}
    ${G('gente', persona, 30, 54)}${G('serv', servidor + leds, 264, 52)}
    ${G('candado', candado('v', 'arco'), 148, 49)}
    ${falla ? G('alerta', '<path class="s" d="M0 -13l14 24h-28z"/><path class="h r" d="M0 -13l14 24h-28z"/><path class="l r g" d="M0 -13l14 24h-28z M0 -4v6 M0 6.4v.2"/>', 30, 26, 'opacity="0"') : G('nuevo', candado('c', 'arco2'), 148, 49, 'opacity="0"')}
    ${T('fecha', 148, 90, '', 'x')}`
  const viaje = (a: string, d: number, h: number, x: number): Animacion => ({ a, ms: 2600, pasos: [[0, { ...mueve(d - x), opacity: 0 }], [0.08, ver(1)], [0.86, ver(1)], [1, { ...mueve(h - x), opacity: 0 }]] })
  if (!falla)
    return {
      svg, ms: 5600,
      anima: [
        viaje('claro', 62, 122, 84), { ...viaje('cifrado', 172, 232, 196) },
        { a: 'nuevo', pasos: [[0, { ...mueve(0, -50), opacity: 0 }], [0.4, { ...mueve(0, -50), opacity: 0 }], [0.48, ver(1)], [0.56, mueve(0, 3)], [0.6, mueve(0, 0)], [0.94, { ...mueve(0), opacity: 1 }], [1, ver(0)]] },
        { a: 'candado', pasos: [[0, mueve(0)], [0.53, { ...mueve(0), opacity: 1 }], [0.66, { ...mueve(0, 40, 'rotate(24deg)'), opacity: 0 }], [0.94, { ...mueve(0), opacity: 0 }], [1, ver(1)]] },
        { a: 'tunel', pasos: [[0, { opacity: 1 }], [0.55, { opacity: 1 }], [0.6, { opacity: 2.4 }], [0.7, { opacity: 1 }], [1, { opacity: 1 }]] },
      ],
    }
  return {
    svg, ms: 5600,
    anima: [
      viaje('claro', 62, 122, 84), viaje('cifrado', 172, 232, 196),
      ...(['claro', 'cifrado'] as const).map((a) => ({ a, pasos: [[0, { visibility: 'visible' }], [0.45, { visibility: 'visible' }], [0.451, { visibility: 'hidden' }], [0.95, { visibility: 'hidden' }], [0.951, { visibility: 'visible' }], [1, { visibility: 'visible' }]] as Paso[] })),
      { a: 'candado', pasos: [[0, mueve(0)], [0.38, mueve(0)], [0.4, mueve(-2)], [0.42, mueve(2)], [0.44, mueve(-2)], [0.46, mueve(0)], [1, mueve(0)]] },
      { a: 'arco', pasos: [[0, { transform: 'none', stroke: LIMA }], [0.45, { transform: 'none', stroke: LIMA }], [0.52, { transform: 'translate(6px,-5px) rotate(28deg)', stroke: EMBER }], [0.92, { transform: 'translate(6px,-5px) rotate(28deg)', stroke: EMBER }], [0.97, { transform: 'none', stroke: LIMA }], [1, { transform: 'none', stroke: LIMA }]] },
      ...(['pared', 'arcob', 'arcoo'] as const).map((a) => ({ a, pasos: [[0, { stroke: LIMA }], [0.46, { stroke: LIMA }], [0.54, { stroke: EMBER }], [0.92, { stroke: EMBER }], [0.97, { stroke: LIMA }], [1, { stroke: LIMA }]] as Paso[] })),
      { a: 'arcof', pasos: [[0, { fill: 'rgb(var(--rgb-lima-linea) / .18)' }], [0.46, { fill: 'rgb(var(--rgb-lima-linea) / .18)' }], [0.54, { fill: 'rgb(var(--rgb-ember-linea) / .2)' }], [0.92, { fill: 'rgb(var(--rgb-ember-linea) / .2)' }], [1, { fill: 'rgb(var(--rgb-lima-linea) / .18)' }]] },
      { a: 'tunel', pasos: [[0, { fill: LIMA, opacity: 0.12 }], [0.46, { fill: LIMA, opacity: 0.12 }], [0.54, { fill: EMBER, opacity: 0.1 }], [0.92, { fill: EMBER, opacity: 0.1 }], [1, { fill: LIMA, opacity: 0.12 }]] },
      { a: 'alerta', pasos: [[0, { opacity: 0, transform: 'scale(.4)' }], [0.54, { opacity: 0, transform: 'scale(.4)' }], [0.6, { opacity: 1, transform: 'scale(1.18)' }], [0.65, { transform: 'scale(1)' }], [0.92, { opacity: 1, transform: 'scale(1)' }], [0.97, { opacity: 0, transform: 'scale(.7)' }], [1, ver(0)]] },
    ],
  }
}

/** Tocar la puerta del sitio y medir cuánto tarda en abrir. */
function sitio({ salud = 'bien' }: DatosEscena): Escena {
  const clase = salud === 'caido' ? 'r' : salud === 'lento' ? 'a' : salud === 'pausado' ? 'n' : 'v'
  const largo = salud === 'caido' ? 172 : salud === 'lento' ? 138 : 34
  const svg = `
    <path class="l t2" stroke-dasharray="2 5" d="M58 40h176"/>
    ${G('pantalla', `<rect class="s" x="-20" y="-16" width="40" height="29" rx="5"/><rect class="f l" x="-20" y="-16" width="40" height="29" rx="5"/><path class="l t2" d="M-8 19h16 M0 13v6"/>${ico(ICONO_TIPO.sitio, 0, -2, 18, `l ${clase}`)}`, 32, 40)}
    ${G('serv', servidor + leds, 262, 40)}
    ${salud === 'caido' ? G('cruz', mal(0, 0, 9), 230, 40) : ''}
    ${salud === 'pausado' ? '' : `<g data-a="ida"><circle class="h c" cx="146" cy="40" r="8"/><circle class="p c" cx="146" cy="40" r="3.4"/></g>`}
    <rect class="h n" x="58" y="76" width="176" height="7" rx="3.5"/>
    <g data-a="barra" style="transform-origin:0 50%"><rect class="p ${clase}" x="58" y="76" width="${salud === 'pausado' ? 0 : largo}" height="7" rx="3.5"/></g>
    <path class="l a" stroke-dasharray="3 3" d="M170 70v19"/>${T('', 170, 99, 'límite', 'x')}
    ${T('dato', 58, 99, '', 'x k', 'start')}`
  if (salud === 'pausado') return { svg, ms: 4000, anima: [{ a: 'pantalla', pasos: [[0, ver(1)], [0.5, ver(0.45)], [1, ver(1)]] }] }
  const dx = 88
  if (salud === 'caido')
    return {
      svg, ms: 3600,
      anima: [
        { a: 'ida', pasos: [[0, { ...mueve(-dx), opacity: 0 }], [0.05, ver(1)], [0.3, { ...mueve(80), opacity: 1 }], [0.36, { ...mueve(70, 6), opacity: 0.8 }], [0.5, { ...mueve(58, 30), opacity: 0 }], [1, ver(0)]] },
        { a: 'cruz', pasos: [[0, { opacity: 0, transform: 'scale(.4)' }], [0.29, { opacity: 0, transform: 'scale(.4)' }], [0.35, { opacity: 1, transform: 'scale(1.25)' }], [0.42, { transform: 'scale(1)' }], [0.92, ver(1)], [1, ver(0)]] },
        { a: 'serv', pasos: [[0, mueve(0)], [0.29, mueve(0)], [0.32, mueve(3)], [0.35, mueve(-2)], [0.38, mueve(0)], [1, mueve(0)]] },
        { a: 'barra', pasos: [[0, { transform: 'scaleX(0)' }], [0.75, { transform: 'scaleX(1)' }], [1, { transform: 'scaleX(1)' }]] },
        ...[0, 1, 2].map((i) => ({ a: `led${i}`, pasos: [[0, { fill: EMBER, opacity: 0.25 }], [0.5, { fill: EMBER, opacity: 1 }], [1, { fill: EMBER, opacity: 0.25 }]] as Paso[], ms: 900 + i * 120 })),
      ],
    }
  const lento = salud === 'lento'
  const f = lento ? 0.82 : 0.4
  return {
    svg, ms: lento ? 4600 : 2800,
    anima: [
      { a: 'ida', pasos: [[0, { ...mueve(-dx), opacity: 0 }], [0.04, ver(1)], [f * 0.42, mueve(84)], [f * (lento ? 0.72 : 0.52), mueve(84)], [f * 0.96, { ...mueve(-dx), opacity: 1 }], [f, ver(0)], [1, ver(0)]] },
      { a: 'serv', pasos: [[0, { transform: 'scale(1)' }], [f * 0.42, { transform: 'scale(1)' }], [f * 0.5, { transform: 'scale(1.07)' }], [f * 0.6, { transform: 'scale(1)' }], [1, { transform: 'scale(1)' }]] },
      { a: 'barra', pasos: [[0, { transform: 'scaleX(0)' }], [f, { transform: 'scaleX(1)', easing: 'linear' }], [1, { transform: 'scaleX(1)' }]] },
      { a: 'pantalla', pasos: [[0, { transform: 'scale(1)' }], [f, { transform: 'scale(1)' }], [f + 0.05, { transform: 'scale(1.08)' }], [f + 0.12, { transform: 'scale(1)' }], [1, { transform: 'scale(1)' }]] },
    ],
  }
}

/** Se paga y sigue prendido; no se paga y se apaga. */
function servicio({ auto, estado }: DatosEscena): Escena {
  const corta = !auto || estado === 'overdue'
  const svg = `
    ${G('hoja', `<rect class="s" x="-23" y="-24" width="46" height="48" rx="6"/><rect class="f l" x="-23" y="-24" width="46" height="48" rx="6"/><path class="l t2" d="M-23 -11h46 M-11 -28v7 M11 -28v7"/>${T('dia', 0, 11, '', 'x k xg')}`, 40, 50)}
    ${T('mes', 40, 90, '', 'x')}
    <path class="l t2" stroke-dasharray="2 5" d="M70 50h42 M186 50h44"/>
    <rect class="s" x="118" y="60" width="62" height="24" rx="5"/><rect class="f l" x="118" y="60" width="62" height="24" rx="5"/><path class="l t2" d="M126 66h46"/>
    ${G('tarjeta', `<rect class="s" x="-21" y="-14" width="42" height="28" rx="4"/><rect class="h ${corta ? 'n' : 'c'}" x="-21" y="-14" width="42" height="28" rx="4"/><rect class="l ${corta ? 't2' : 'c'}" x="-21" y="-14" width="42" height="28" rx="4"/><path class="l ${corta ? 't2' : 'c'}" d="M-21 -5h42 M-14 6h10"/>`, 149, 40)}
    ${corta ? G('cruz', mal(0, 0, 9), 149, 74, 'opacity="0"') : G('ok', bien(0, 0, 9), 149, 74, 'opacity="0"')}
    ${G('serv', servidor + leds, 256, 50)}
    ${T('detalle', 256, 90, '', 'x')}`
  const pulso = { transform: 'scale(1)' }
  if (!corta)
    return {
      svg, ms: 4400,
      anima: [
        { a: 'hoja', pasos: [[0, pulso], [0.1, { transform: 'scale(1.09)' }], [0.18, pulso], [1, pulso]] },
        { a: 'tarjeta', pasos: [[0, mueve(0, -8)], [0.2, mueve(0, -8)], [0.36, mueve(0, 16)], [0.5, mueve(0, 16)], [0.64, mueve(0, -8)], [1, mueve(0, -8)]] },
        { a: 'ok', pasos: [[0, { opacity: 0, transform: 'scale(.4)' }], [0.4, { opacity: 0, transform: 'scale(.4)' }], [0.48, { opacity: 1, transform: 'scale(1.2)' }], [0.54, { transform: 'scale(1)' }], [0.9, ver(1)], [1, ver(0)]] },
        ...[0, 1, 2].map((i) => ({ a: `led${i}`, ms: 1300 + i * 210, pasos: [[0, ver(1)], [0.5, ver(0.3)], [1, ver(1)]] as Paso[] })),
      ],
    }
  return {
    svg, ms: 5200,
    anima: [
      { a: 'hoja', pasos: [[0, pulso], [0.2, pulso], [0.27, { transform: 'scale(1.1) rotate(-3deg)' }], [0.34, pulso], [1, pulso]] },
      { a: 'tarjeta', pasos: [[0, { ...mueve(0, -8), opacity: 0.45 }], [0.5, { ...mueve(0, -11), opacity: 0.45 }], [1, { ...mueve(0, -8), opacity: 0.45 }]] },
      { a: 'cruz', pasos: [[0, { opacity: 0, transform: 'scale(.4)' }], [0.34, { opacity: 0, transform: 'scale(.4)' }], [0.4, { opacity: 1, transform: 'scale(1.2)' }], [0.45, { transform: 'scale(1)' }], [0.92, ver(1)], [1, ver(0)]] },
      ...[0, 1, 2].map((i) => ({ a: `led${i}`, pasos: [[0, { fill: LIMA, opacity: 1 }], [0.48 + i * 0.07, { fill: LIMA, opacity: 1 }], [0.5 + i * 0.07, { fill: EMBER, opacity: 1 }], [0.56 + i * 0.07, { fill: EMBER, opacity: 0.12 }], [0.94, { fill: EMBER, opacity: 0.12 }], [1, { fill: LIMA, opacity: 1 }]] as Paso[] })),
      { a: 'serv', pasos: [[0, ver(1)], [0.7, ver(1)], [0.78, ver(0.45)], [0.94, ver(0.45)], [1, ver(1)]] },
    ],
  }
}

/** La llave abre el servicio ajeno; el día que caduca deja de girar. */
function llave(_: DatosEscena): Escena {
  const svg = `
    <path class="l t2" stroke-dasharray="2 5" d="M174 50h30"/>
    ${[0, 1].map((i) => `<circle data-a="dato${i}" class="p c" cx="${182 + i * 14}" cy="50" r="2.4"/>`).join('')}
    <circle class="s" cx="150" cy="50" r="23"/><circle data-a="chapa" class="f l" cx="150" cy="50" r="23"/><path class="l i" d="M150 43a4.5 4.5 0 0 1 2.4 8.3l1.6 8.2h-8l1.6-8.2a4.5 4.5 0 0 1 2.4-8.3z"/>
    ${G('llave', `<g data-a="giro"><circle data-a="aro" class="l c g" cx="-30" cy="0" r="10"/><path data-a="diente" class="l c g" d="M-20 0h30 M2 0v7 M9 0v6"/></g>`, 128, 50)}
    ${G('ventana', ventana(78, 54, pagina(78)), 206, 23)}
    ${G('apagon', `<rect class="s" x="1" y="12" width="76" height="41" rx="4"/>${mal(39, 32, 9)}`, 206, 23, 'opacity="0"')}
    ${T('fecha', 66, 88, '', 'x k')}`
  return {
    svg, ms: 5600,
    anima: [
      { a: 'llave', pasos: [[0, mueve(-34)], [0.06, mueve(-34)], [0.18, mueve(4)], [0.62, mueve(4)], [0.72, mueve(-14, 6, 'rotate(-8deg)')], [0.92, mueve(-14, 6, 'rotate(-8deg)')], [1, mueve(-34)]] },
      { a: 'aro', pasos: [[0, { transform: 'scaleY(1)', stroke: 'rgb(var(--rgb-cian-linea))' }], [0.18, { transform: 'scaleY(1)' }], [0.26, { transform: 'scaleY(.35)' }], [0.58, { transform: 'scaleY(.35)', stroke: 'rgb(var(--rgb-cian-linea))' }], [0.64, { transform: 'scaleY(1)', stroke: EMBER }], [0.94, { stroke: EMBER }], [1, { transform: 'scaleY(1)', stroke: 'rgb(var(--rgb-cian-linea))' }]] },
      { a: 'diente', pasos: [[0, { stroke: 'rgb(var(--rgb-cian-linea))', strokeDasharray: '60 0' }], [0.58, { stroke: 'rgb(var(--rgb-cian-linea))', strokeDasharray: '60 0' }], [0.66, { stroke: EMBER, strokeDasharray: '3 4' }], [0.94, { stroke: EMBER, strokeDasharray: '3 4' }], [1, { stroke: 'rgb(var(--rgb-cian-linea))', strokeDasharray: '60 0' }]] },
      { a: 'chapa', pasos: [[0, { stroke: NEUTRO }], [0.24, { stroke: NEUTRO }], [0.28, { stroke: LIMA }], [0.58, { stroke: LIMA }], [0.64, { stroke: EMBER }], [0.94, { stroke: EMBER }], [1, { stroke: NEUTRO }]] },
      ...[0, 1].map((i) => ({ a: `dato${i}`, pasos: [[0, ver(0)], [0.28, { ...mueve(-8 - i * 14), opacity: 0 }], [0.3 + i * 0.05, ver(1)], [0.42, mueve(22 - i * 14)], [0.421, mueve(-8 - i * 14)], [0.56, { ...mueve(22 - i * 14), opacity: 1 }], [0.58, ver(0)], [1, ver(0)]] as Paso[] })),
      { a: 'apagon', pasos: [[0, ver(1)], [0.28, ver(1)], [0.33, ver(0)], [0.62, ver(0)], [0.65, ver(0.9)], [0.68, ver(0.3)], [0.72, ver(1)], [1, ver(1)]] },
    ],
  }
}

/** La cuenta sale; la plata vuelve, o no, y los días se acumulan. */
function cobro({ estado }: DatosEscena): Escena {
  const tarde = estado === 'overdue'
  const marcas = Array.from({ length: 24 }, (_, i) => `<path data-a="d${i}" class="l ${tarde && i >= 12 ? 'r g' : 't2'}" d="M${62 + i * 7.5} 78v${tarde && i >= 12 ? 12 : 8}"/>`).join('')
  const svg = `
    ${G('yo', `${persona}${T('', 0, 27, 'tú', 'x')}`, 30, 42)}${G('cliente', `${persona}${T('', 0, 27, 'cliente', 'x')}`, 266, 42)}
    <path class="l t2" stroke-dasharray="2 5" d="M52 36C100 8 196 8 244 36"/>
    <path class="l t2" stroke-dasharray="2 5" d="M244 50C196 66 100 66 52 50"/>
    ${G('papel', `<path class="s" d="M-9 -12h18v24l-4.5-3-4.5 3-4.5-3-4.5 3z"/><path class="f l" d="M-9 -12h18v24l-4.5-3-4.5 3-4.5-3-4.5 3z"/><path class="l t2" d="M-4 -5h8 M-4 0h8"/>`, 238, 30)}
    ${G('moneda', moneda, 148, 62, tarde ? 'opacity=".28"' : '')}
    ${marcas}<path class="l a" stroke-dasharray="3 3" d="M148 73v20"/>${T('plazo', 148, 102, 'plazo', 'x')}
    ${T('van', 290, 90, '', tarde ? 'x r' : 'x', 'end')}`
  return {
    svg, ms: 5600,
    anima: [
      { a: 'papel', pasos: [[0, { ...mueve(-182, 6, 'scale(.8)'), opacity: 0 }], [0.05, ver(1)], [0.12, mueve(-128, -12, 'scale(.95)')], [0.2, mueve(-56, -12)], [0.28, mueve(0)], [1, mueve(0)]] },
      { a: 'cliente', pasos: [[0, { transform: 'scale(1)' }], [0.28, { transform: 'scale(1)' }], [0.33, { transform: 'scale(1.08)' }], [0.4, { transform: 'scale(1)' }], [1, { transform: 'scale(1)' }]] },
      ...Array.from({ length: 24 }, (_, i) => ({ a: `d${i}`, pasos: [[0, { transform: 'scaleY(.2)', opacity: 0 }], [0.3 + i * 0.018, { transform: 'scaleY(.2)', opacity: 0 }], [0.34 + i * 0.018, { transform: 'none', opacity: tarde || i < 14 ? 1 : 0 }], [0.95, { transform: 'none', opacity: tarde || i < 14 ? 1 : 0 }], [1, ver(0)]] as Paso[] })),
      tarde
        ? { a: 'moneda', pasos: [[0, ver(0)], [0.5, { ...mueve(0), opacity: 0 }], [0.6, ver(0.4)], [0.68, ver(0.1)], [0.76, ver(0.4)], [0.84, ver(0.1)], [0.95, ver(0.3)], [1, ver(0)]] }
        : { a: 'moneda', pasos: [[0, { ...mueve(88, -10), opacity: 0 }], [0.58, { ...mueve(88, -10), opacity: 0 }], [0.62, ver(1)], [0.72, mueve(0, 0)], [0.84, mueve(-90, -14)], [0.9, { ...mueve(-104, -18, 'scale(.3)'), opacity: 0 }], [1, ver(0)]] },
      ...(tarde ? [] : [{ a: 'yo', pasos: [[0, { transform: 'scale(1)' }], [0.87, { transform: 'scale(1)' }], [0.92, { transform: 'scale(1.1)' }], [1, { transform: 'scale(1)' }]] as Paso[] }]),
    ],
  }
}

/** Una entrega prometida: el trabajo avanza hacia la bandera. */
function hito({ estado }: DatosEscena): Escena {
  const tarde = estado === 'overdue'
  const x = tarde ? 150 : 236
  const svg = `
    <path class="l t2" d="M24 78h248"/><path data-a="hecho" class="l ${tarde ? 'r' : 'c'} g" pathLength="100" d="M24 78h${tarde ? 224 : 150}"/>
    ${[24, 86, 148, 210].map((c, i) => `<circle class="s" cx="${c}" cy="78" r="4"/><circle data-a="p${i}" class="p ${c <= 174 || tarde ? (tarde ? 'r' : 'c') : 'n'}" cx="${c}" cy="78" r="3.4"/>`).join('')}
    ${G('bandera', `<path class="l ${tarde ? 'r' : 'v'} g" d="M0 34V-20"/><path data-a="tela" class="h ${tarde ? 'r' : 'v'}" d="M0 -20c9 -5 16 5 28 0v17c-12 5 -19 -5 -28 0z"/><path class="l ${tarde ? 'r' : 'v'}" d="M0 -20c9 -5 16 5 28 0v17c-12 5 -19 -5 -28 0z"/>`, x, 43)}
    ${G('paso', `<circle class="h ${tarde ? 'r' : 'c'}" r="9"/><circle class="p ${tarde ? 'r' : 'c'}" r="4.4"/>`, tarde ? 248 : 174, 78)}
    ${T('fecha', x, 98, '', 'x k')}`
  return {
    svg, ms: 4800,
    anima: [
      { a: 'hecho', pasos: [[0, { strokeDasharray: '0 100' }], [0.55, { strokeDasharray: '100 100' }], [1, { strokeDasharray: '100 100' }]] },
      { a: 'paso', pasos: [[0, mueve(tarde ? -224 : -150)], [0.55, mueve(0)], [0.62, mueve(0, 0, 'scale(1.25)')], [0.7, mueve(0)], [1, mueve(0)]] },
      { a: 'tela', ms: 1500, pasos: [[0, { transform: 'skewY(0deg) scaleX(1)' }], [0.5, { transform: 'skewY(-7deg) scaleX(.9)' }], [1, { transform: 'skewY(0deg) scaleX(1)' }]] },
      { a: 'bandera', pasos: [[0, mueve(0)], [0.52, mueve(0)], [0.58, mueve(0, -5)], [0.66, mueve(0)], [1, mueve(0)]] },
    ],
  }
}

/** Alguien espera que le escribas. */
function seguimiento({ estado }: DatosEscena): Escena {
  const tarde = estado === 'overdue'
  const svg = `
    ${G('otro', persona, 30, 56)}${G('yo', persona, 266, 56)}
    ${G('suyo', `<path class="s" d="M-44 -14h88a8 8 0 0 1 8 8v12a8 8 0 0 1 -8 8h-84l-12 8v-28a8 8 0 0 1 8 -8z"/><path class="f l" d="M-44 -14h88a8 8 0 0 1 8 8v12a8 8 0 0 1 -8 8h-84l-12 8v-28a8 8 0 0 1 8 -8z"/><path class="l t2" d="M-38 -5h64 M-38 3h42"/>`, 106, 34)}
    ${G('mio', `<path class="s" d="M-34 -12h64a8 8 0 0 1 8 8v24l-12 -8h-60a8 8 0 0 1 -8 -8v-8a8 8 0 0 1 8 -8z"/><path class="h ${tarde ? 'n' : 'c'}" d="M-34 -12h64a8 8 0 0 1 8 8v24l-12 -8h-60a8 8 0 0 1 -8 -8v-8a8 8 0 0 1 8 -8z"/>${[-14, 0, 14].map((x, i) => `<circle data-a="t${i}" class="p ${tarde ? 'n' : 'c'}" cx="${x}" cy="0" r="2.8"/>`).join('')}`, 200, 70)}
    ${G('reloj', `<circle class="s" r="13"/><circle class="h ${tarde ? 'r' : 'a'}" r="13"/><circle class="l ${tarde ? 'r' : 'a'}" r="13"/><g data-a="manecilla"><circle r="9" fill="none"/><path class="l ${tarde ? 'r' : 'a'} g" d="M0 0v-8"/></g><path class="l ${tarde ? 'r' : 'a'}" d="M0 0h5"/>`, 266, 22)}
    ${T('fecha', 200, 98, '', 'x')}`
  return {
    svg, ms: 4200,
    anima: [
      { a: 'suyo', pasos: [[0, { opacity: 0, transform: 'translateX(-10px) scale(.92)' }], [0.1, { opacity: 1, transform: 'none' }], [0.95, { opacity: 1, transform: 'none' }], [1, ver(0)]] },
      { a: 'manecilla', ms: tarde ? 1400 : 4200, pasos: [[0, { transform: 'rotate(0deg)' }], [1, { transform: 'rotate(360deg)', easing: 'linear' }]] },
      { a: 'mio', pasos: [[0, { opacity: 0, transform: 'scale(.8)' }], [0.3, { opacity: 0, transform: 'scale(.8)' }], [0.38, { opacity: 1, transform: 'none' }], [0.95, ver(1)], [1, ver(0)]] },
      ...[0, 1, 2].map((i) => ({ a: `t${i}`, ms: 900, pasos: [[0, mueve(0)], [0.2 + i * 0.14, mueve(0, -4)], [0.45 + i * 0.14, mueve(0)], [1, mueve(0)]] as Paso[] })),
    ],
  }
}

/** Una marca cruza la línea: cambia de color y suena el celular. */
function umbral({ umbral: d = 30, tipo = 'dominio' }: DatosEscena): Escena {
  const [clase, color, tono] = d >= 30 ? ['a', AMBAR, 0.3] : d > 0 ? ['r', EMBER, 0.3] : ['r', EMBER, 1]
  const svg = `
    <defs>${rayado}</defs>
    ${d === 0 ? '<rect x="8" y="14" width="82" height="58" fill="url(#ez-raya)"/>' : `<rect class="h ${clase}" x="8" y="14" width="82" height="58" rx="4" opacity=".6"/>`}
    <path class="l t2" stroke-dasharray="2 6" d="M10 43h186"/>
    <path data-a="linea" class="l ${d === 0 ? 'c g' : `${clase} g`}" ${d === 0 ? '' : 'stroke-dasharray="4 4"'} d="M90 10v66"/>
    ${T('', 90, 92, d === 0 ? 'hoy' : `${d} días`, 'x k')}
    ${G('marca', marca(tipo), 52, 43)}
    ${G('senal', `<path class="l ${clase} g" d="M0 -5a7 7 0 0 1 0 10 M5 -9a13 13 0 0 1 0 18"/>`, 204, 43, 'opacity="0"')}
    ${G('celular', celular(G('aviso', aviso(clase), 0, -13)), 256, 52)}`
  return {
    svg, ms: 4600,
    anima: [
      { a: 'marca', pasos: [[0, { ...mueve(126), opacity: 0 }], [0.06, ver(1)], [0.42, mueve(40)], [0.47, mueve(34, 0, 'scale(1.2)')], [0.54, mueve(28)], [0.95, { ...mueve(0), opacity: 1 }], [1, { ...mueve(0), opacity: 0 }]] },
      { a: 'disco', pasos: [[0, { fill: NEUTRO, opacity: 0.2 }], [0.42, { fill: NEUTRO, opacity: 0.2 }], [0.46, { fill: color, opacity: 1 }], [0.56, { fill: color, opacity: tono }], [1, { fill: color, opacity: tono }]] },
      { a: 'anillo', pasos: [[0, { stroke: NEUTRO, strokeDasharray: '100 100' }], [0.42, { stroke: NEUTRO, strokeDasharray: `${d >= 30 ? 100 : 30} 100` }], [0.46, { stroke: color }], [1, { stroke: color, strokeDasharray: `${d >= 30 ? 70 : d > 0 ? 14 : 100} 100` }]] },
      ...(d === 0 ? [seLlena(0.42)] : []),
      { a: 'linea', pasos: [[0, { transform: 'none' }], [0.42, { transform: 'none' }], [0.46, { transform: 'scaleY(1.12)' }], [0.54, { transform: 'none' }], [1, { transform: 'none' }]] },
      { a: 'senal', pasos: [[0, { ...mueve(-60), opacity: 0 }], [0.46, { ...mueve(-60), opacity: 0 }], [0.5, ver(1)], [0.58, { ...mueve(8), opacity: 1 }], [0.62, ver(0)], [1, ver(0)]] },
      { a: 'aviso', pasos: [[0, { ...mueve(0, -16), opacity: 0 }], [0.6, { ...mueve(0, -16), opacity: 0 }], [0.67, { ...mueve(0), opacity: 1 }], [0.96, ver(1)], [1, ver(0)]] },
      { a: 'celular', pasos: [[0, mueve(0)], [0.6, mueve(0)], [0.62, mueve(-2, 0, 'rotate(-3deg)')], [0.64, mueve(2, 0, 'rotate(3deg)')], [0.66, mueve(-2, 0, 'rotate(-2deg)')], [0.68, mueve(1, 0, 'rotate(2deg)')], [0.7, mueve(0)], [1, mueve(0)]] },
    ],
  }
}

/** A escala real lo urgente no se vería: por eso lo lejano va apretado. */
function lejos(_: DatosEscena): Escena {
  const real = [24, 28.5, 43, 84, 272]
  const aqui = [24, 88, 158, 218, 272]
  const nombres = ['hoy', '7 d', '30 d', '3 m', '1 año']
  const svg = `
    <path class="l t2" d="M24 58h248"/>
    ${aqui.map((x, i) => `<g transform="translate(${x} 58)"><g data-a="n${i}"><path class="l ${i === 0 ? 'c g' : i === 1 ? 'r g' : i === 2 ? 'a g' : ''}" d="M0 -22v32"/><circle class="s" r="4.5"/><circle class="p ${i === 0 ? 'c' : i === 1 ? 'r' : i === 2 ? 'a' : 'n'}" r="3.6"/>${T('', 0, 24, nombres[i], 'x')}</g></g>`).join('')}
    ${G('real', T('', 0, 0, 'a escala real', 'x k'), 148, 16, 'opacity="0"')}${G('asi', T('', 0, 0, 'como se dibuja aquí', 'x k'), 148, 16)}`
  return {
    svg, ms: 6000,
    anima: [
      ...aqui.map((x, i) => ({ a: `n${i}`, pasos: [[0, mueve(real[i]! - x)], [0.32, mueve(real[i]! - x)], [0.5, mueve(0)], [0.92, mueve(0)], [1, mueve(real[i]! - x)]] as Paso[] })),
      { a: 'real', pasos: [[0, ver(1)], [0.32, ver(1)], [0.4, ver(0)], [0.94, ver(0)], [1, ver(1)]] },
      { a: 'asi', pasos: [[0, ver(0)], [0.4, ver(0)], [0.48, ver(1)], [0.9, ver(1)], [0.95, ver(0)], [1, ver(0)]] },
    ],
  }
}

/** Pasó de fecha y sigue alejándose. */
function pasado({ tipo = 'cobro' }: DatosEscena): Escena {
  const dias = ['1 día', '5 días', '12 días', '30 días']
  const svg = `
    <defs>${rayado}</defs><rect x="8" y="14" width="180" height="58" fill="url(#ez-raya)"/>
    <path class="l t2" stroke-dasharray="2 6" d="M10 43h276"/><path class="l c g" d="M188 10v66"/>${T('', 188, 92, 'hoy', 'x k')}
    ${G('marca', marca(tipo), 60, 43)}
    ${dias.map((t, i) => `<g data-a="c${i}" ${i < 3 ? 'opacity="0"' : ''}>${T('', 60, 92, t, 'x r')}</g>`).join('')}`
  return {
    svg, ms: 5000,
    anima: [
      { a: 'marca', pasos: [[0, { ...mueve(200), opacity: 0 }], [0.06, ver(1)], [0.2, mueve(128)], [0.26, mueve(112, 0, 'scale(1.2)')], [0.34, mueve(96)], [0.92, { ...mueve(0), opacity: 1 }], [1, { ...mueve(0), opacity: 0 }]] },
      { a: 'disco', pasos: [[0, { fill: NEUTRO, opacity: 0.2 }], [0.2, { fill: NEUTRO, opacity: 0.2 }], [0.25, { fill: EMBER, opacity: 1 }], [1, { fill: EMBER, opacity: 1 }]] },
      seLlena(0.2),
      { a: 'anillo', pasos: [[0, { stroke: AMBAR, strokeDasharray: '20 100' }], [0.2, { stroke: AMBAR, strokeDasharray: '0 100' }], [0.25, { stroke: EMBER, strokeDasharray: '100 100' }], [1, { stroke: EMBER, strokeDasharray: '100 100' }]] },
      ...dias.map((_, i) => ({ a: `c${i}`, pasos: [[0, ver(0)], [0.26 + i * 0.16, ver(0)], [0.27 + i * 0.16, ver(1)], [Math.min(0.96, 0.42 + i * 0.16), ver(1)], [Math.min(0.97, 0.43 + i * 0.16), ver(i === 3 ? 1 : 0)], [1, ver(0)]] as Paso[] })),
    ],
  }
}

/** Se renueva solo: antes de llegar a hoy salta a su nueva fecha. */
function renueva({ tipo = 'dominio' }: DatosEscena): Escena {
  const svg = `
    <path class="l t2" stroke-dasharray="2 6" d="M10 56h276"/><path class="l c g" d="M54 16v66"/>${T('', 54, 97, 'hoy', 'x k')}
    <path class="l r g" stroke-dasharray="4 4" d="M108 22v60"/><path class="l a g" stroke-dasharray="4 4" d="M168 22v60"/>${T('', 108, 97, '7 días', 'x')}${T('', 168, 97, '30 días', 'x')}
    <path data-a="arco" class="l v" pathLength="100" stroke-dasharray="100 100" d="M72 50C110 -4 200 -4 250 42"/>
    ${G('marca', marca(tipo, true), 256, 56)}${G('mas', T('', 0, 0, 'renovado', 'x v'), 256, 30, 'opacity="0"')}`
  return {
    svg, ms: 5200,
    anima: [
      { a: 'marca', pasos: [[0, mueve(-28)], [0.42, { ...mueve(-184), easing: 'linear' }], [0.5, mueve(-140, -34)], [0.58, mueve(-60, -38)], [0.68, mueve(0)], [0.72, mueve(0, 0, 'scale(1.12)')], [0.78, mueve(0)], [1, mueve(-28)]] },
      { a: 'anillo', pasos: [[0, { stroke: NEUTRO, strokeDasharray: '92 100' }], [0.18, { stroke: AMBAR, strokeDasharray: '60 100' }], [0.3, { stroke: EMBER, strokeDasharray: '24 100' }], [0.42, { stroke: EMBER, strokeDasharray: '2 100' }], [0.6, { stroke: LIMA, strokeDasharray: '100 100' }], [0.85, { stroke: NEUTRO, strokeDasharray: '100 100' }], [1, { stroke: NEUTRO, strokeDasharray: '92 100' }]] },
      { a: 'orbita', ms: 2600, pasos: [[0, { transform: 'rotate(0deg)' }], [1, { transform: 'rotate(360deg)', easing: 'linear' }]] },
      { a: 'arco', pasos: [[0, { strokeDasharray: '0 100', opacity: 0 }], [0.42, { strokeDasharray: '0 100', opacity: 1 }], [0.68, { strokeDasharray: '100 100', opacity: 1 }], [0.86, ver(0)], [1, ver(0)]] },
      { a: 'mas', pasos: [[0, ver(0)], [0.58, { ...mueve(0, 5), opacity: 0 }], [0.68, { ...mueve(0), opacity: 1 }], [0.9, ver(1)], [0.97, ver(0)], [1, ver(0)]] },
    ],
  }
}

/** Mover el control mueve todo lo demás. */
function tiempo(_: DatosEscena): Escena {
  const m: [Tipo, number, number][] = [['dominio', 128, 26], ['servicio', 196, 26], ['certificado', 254, 26]]
  const svg = `
    <path class="l t2" stroke-dasharray="2 6" d="M10 30h276"/><path class="l c g" d="M54 8v44"/>
    ${m.map(([t, x], i) => G(`m${i}`, `<circle class="s" r="13"/><circle data-a="f${i}" class="h n" r="12"/><circle data-a="b${i}" class="l" r="12.5"/>${ico(ICONO_TIPO[t], 0, 0, 12, 'l i')}`, x, 30)).join('')}
    <path class="l t2" d="M30 82h236"/><g data-a="lleno" style="transform-origin:0 50%"><path class="l c g" d="M30 82h236"/></g>
    ${[78, 118, 170].map((x, i) => `<g data-a="tallo${i}" style="transform-origin:50% 100%"><path class="l ${i === 1 ? 'r' : 'a'}" d="M${x} 78v-10"/><circle class="s" cx="${x}" cy="66" r="3.4"/><circle class="l ${i === 1 ? 'r' : 'a'}" cx="${x}" cy="66" r="3.2"/></g>`).join('')}
    ${G('perilla', '<circle class="s" r="9"/><circle class="p c" r="7.5"/><circle class="s" r="3"/>', 30, 82)}
    ${G('mano', '<path class="s" d="M0 0l0 15 4-4 3 7 3-1.4-3-6.6 5.6-.6z"/><path class="p k2" d="M0 0l0 15 4-4 3 7 3-1.4-3-6.6 5.6-.6z"/>', 34, 86)}`
  const viaje = (x: number): Paso[] => [[0, mueve(0)], [0.12, mueve(0)], [0.62, mueve(x)], [0.76, mueve(x)], [0.94, mueve(0)], [1, mueve(0)]]
  return {
    svg, ms: 5600,
    anima: [
      { a: 'perilla', pasos: viaje(150) }, { a: 'mano', pasos: viaje(150) },
      { a: 'lleno', pasos: [[0, { transform: 'scaleX(0)' }], [0.12, { transform: 'scaleX(0)' }], [0.62, { transform: 'scaleX(.636)' }], [0.76, { transform: 'scaleX(.636)' }], [0.94, { transform: 'scaleX(0)' }], [1, { transform: 'scaleX(0)' }]] },
      ...m.map((_, i) => ({ a: `m${i}`, pasos: viaje(-96 + i * 8) })),
      ...[0, 1].map((i) => ({ a: `f${i}`, pasos: [[0, { fill: NEUTRO, opacity: 0.2 }], [0.3 + i * 0.2, { fill: NEUTRO, opacity: 0.2 }], [0.34 + i * 0.2, { fill: i ? AMBAR : EMBER, opacity: i ? 0.3 : 1 }], [0.8, { fill: i ? AMBAR : EMBER, opacity: i ? 0.3 : 1 }], [0.88, { fill: NEUTRO, opacity: 0.2 }], [1, { fill: NEUTRO, opacity: 0.2 }]] as Paso[] })),
      ...[0, 1, 2].map((i) => { const t = 0.24 + i * 0.14; return { a: `tallo${i}`, pasos: [[0, { transform: 'none' }], [t, { transform: 'none' }], [t + 0.03, { transform: 'rotate(-24deg)' }], [t + 0.07, { transform: 'rotate(18deg)' }], [t + 0.11, { transform: 'none' }], [1, { transform: 'none' }]] as Paso[] } }),
    ],
  }
}

/** La tarjeta se rechaza: lo automático deja de serlo. */
function falla({ tipo = 'dominio' }: DatosEscena): Escena {
  const svg = `
    <defs>${rayado}</defs><rect x="112" y="16" width="40" height="66" fill="url(#ez-raya)"/>
    <path class="l t2" stroke-dasharray="2 6" d="M114 48h172"/><path class="l c g" d="M152 14v68"/>${T('', 152, 97, 'hoy', 'x k')}
    <rect class="s" x="14" y="50" width="70" height="30" rx="6"/><rect class="f l" x="14" y="50" width="70" height="30" rx="6"/><path class="l t2" d="M24 58h50"/>
    ${G('tarjeta', '<rect class="s" x="-23" y="-15" width="46" height="30" rx="4"/><rect class="h r" x="-23" y="-15" width="46" height="30" rx="4"/><rect class="l r" x="-23" y="-15" width="46" height="30" rx="4"/><path class="l r" d="M-23 -5h46 M-15 6h10"/>', 49, 30)}
    ${G('cruz', mal(0, 0, 9), 49, 66)}
    ${G('marca', marca(tipo, true), 132, 48)}`
  return {
    svg, ms: 5000,
    anima: [
      { a: 'tarjeta', pasos: [[0, mueve(0, -4)], [0.14, mueve(0, -4)], [0.26, mueve(0, 18)], [0.3, mueve(-2, 18)], [0.32, mueve(2, 18)], [0.34, mueve(-2, 18)], [0.36, mueve(0, 18)], [0.48, mueve(0, -4)], [1, mueve(0, -4)]] },
      { a: 'cruz', pasos: [[0, { opacity: 0, transform: 'scale(.4)' }], [0.3, { opacity: 0, transform: 'scale(.4)' }], [0.36, { opacity: 1, transform: 'scale(1.25)' }], [0.42, { transform: 'scale(1)' }], [0.95, ver(1)], [1, ver(0)]] },
      { a: 'orbita', pasos: [[0, { transform: 'rotate(0deg)', opacity: 1 }], [0.36, { transform: 'rotate(420deg)', opacity: 1, easing: 'linear' }], [0.46, { transform: 'rotate(440deg) translateY(10px)', opacity: 0 }], [1, ver(0)]] },
      { a: 'marca', pasos: [[0, mueve(130)], [0.36, { ...mueve(84), easing: 'linear' }], [0.74, { ...mueve(20), easing: 'linear' }], [0.79, mueve(12, 0, 'scale(1.18)')], [0.86, mueve(4)], [0.96, { ...mueve(0), opacity: 1 }], [1, { ...mueve(0), opacity: 0 }]] },
      { a: 'disco', pasos: [[0, { fill: NEUTRO, opacity: 0.2 }], [0.74, { fill: AMBAR, opacity: 0.3 }], [0.78, { fill: EMBER, opacity: 1 }], [1, { fill: EMBER, opacity: 1 }]] },
      seLlena(0.74),
      { a: 'anillo', pasos: [[0, { stroke: NEUTRO, strokeDasharray: '80 100' }], [0.4, { stroke: AMBAR, strokeDasharray: '50 100' }], [0.74, { stroke: EMBER, strokeDasharray: '2 100' }], [0.78, { stroke: EMBER, strokeDasharray: '100 100' }], [1, { stroke: EMBER, strokeDasharray: '100 100' }]] },
    ],
  }
}

/** De madrugada se revisa todo; el aviso espera a las ocho. */
function avisoCelular(_: DatosEscena): Escena {
  const filas = [0, 1, 2, 3].map((i) => `<rect class="h n" x="0" y="${i * 13}" width="86" height="9" rx="3"/><path class="l t2" d="M14 ${i * 13 + 4.5}h${[48, 36, 54, 30][i]}"/><circle data-a="v${i}" class="p ${i === 2 ? 'r' : 'v'}" cx="6" cy="${i * 13 + 4.5}" r="2.6"/>`).join('')
  const svg = `
    <g transform="translate(24 36)">${filas}<rect data-a="lupa" class="h c" x="-4" y="-3" width="94" height="14" rx="4"/></g>
    ${T('', 67, 24, '3 a. m. revisa', 'x k')}${T('', 172, 24, '8 a. m. entrega', 'x k')}
    <path class="l t2" stroke-dasharray="2 5" d="M118 72C140 92 200 92 222 66"/>
    ${G('astro', '<g data-a="luna"><path class="h c" d="M4 -9a9.5 9.5 0 1 0 6 14a8 8 0 0 1 -6 -14z"/><path class="l c" d="M4 -9a9.5 9.5 0 1 0 6 14a8 8 0 0 1 -6 -14z"/></g><g data-a="sol" opacity="0"><circle class="h a" r="7"/><circle class="l a" r="7"/><path class="l a" d="M0 -11v-3 M0 11v3 M11 0h3 M-11 0h-3 M8 -8l2-2 M-8 8l-2 2 M8 8l2 2 M-8 -8l-2-2"/></g>', 172, 52)}
    ${G('sobre', '<circle class="h r" r="7"/><circle class="p r" r="3.4"/>', 172, 87, 'opacity="0"')}
    ${G('celular', celular(G('aviso', aviso('r'), 0, -13)), 252, 52)}`
  return {
    svg, ms: 6000,
    anima: [
      { a: 'lupa', pasos: [[0, { ...mueve(0, -4), opacity: 0 }], [0.05, ver(1)], [0.12, mueve(0, 0)], [0.18, mueve(0, 13)], [0.24, mueve(0, 26)], [0.3, mueve(0, 39)], [0.35, { ...mueve(0, 43), opacity: 0 }], [1, ver(0)]] },
      ...[0, 1, 2, 3].map((i) => ({ a: `v${i}`, pasos: [[0, { opacity: 0.15, transform: 'scale(1)' }], [0.1 + i * 0.06, { opacity: 0.15, transform: 'scale(1)' }], [0.14 + i * 0.06, { opacity: 1, transform: 'scale(1.6)' }], [0.2 + i * 0.06, { opacity: 1, transform: 'scale(1)' }], [0.96, ver(1)], [1, ver(0.15)]] as Paso[] })),
      { a: 'sobre', pasos: [[0, ver(0)], [0.34, { ...mueve(-56, -14), opacity: 0 }], [0.38, ver(1)], [0.48, mueve(-20, 0)], [0.58, mueve(0, 0)], [0.66, mueve(20, -2)], [0.74, { ...mueve(52, -20), opacity: 1 }], [0.77, ver(0)], [1, ver(0)]] },
      { a: 'luna', pasos: [[0, { ...mueve(0), opacity: 1 }], [0.46, { ...mueve(0), opacity: 1 }], [0.56, { ...mueve(10, 10), opacity: 0 }], [0.95, ver(0)], [1, { ...mueve(0), opacity: 1 }]] },
      { a: 'sol', pasos: [[0, { opacity: 0, transform: 'translate(-10px,12px) rotate(-60deg)' }], [0.5, { opacity: 0, transform: 'translate(-10px,12px) rotate(-60deg)' }], [0.62, { opacity: 1, transform: 'none' }], [0.95, { opacity: 1, transform: 'rotate(30deg)' }], [1, ver(0)]] },
      { a: 'aviso', pasos: [[0, { ...mueve(0, -16), opacity: 0 }], [0.76, { ...mueve(0, -16), opacity: 0 }], [0.82, { ...mueve(0), opacity: 1 }], [0.97, ver(1)], [1, ver(0)]] },
      { a: 'celular', pasos: [[0, mueve(0)], [0.76, mueve(0)], [0.78, mueve(-2, 0, 'rotate(-3deg)')], [0.8, mueve(2, 0, 'rotate(3deg)')], [0.82, mueve(-1, 0, 'rotate(-2deg)')], [0.84, mueve(0)], [1, mueve(0)]] },
    ],
  }
}

/** La copia por correo, con el detalle completo. */
function correo(_: DatosEscena): Escena {
  const svg = `
    <path class="l t2" stroke-dasharray="2 5" d="M66 70C110 20 170 20 214 56"/>
    ${G('origen', `<rect class="s" x="-22" y="-22" width="44" height="44" rx="8"/><rect class="f l" x="-22" y="-22" width="44" height="44" rx="8"/>${ico(ICONO.campana, 0, 0, 22, 'l r')}`, 42, 56)}
    ${G('sobre', '<rect class="s" x="-17" y="-12" width="34" height="24" rx="4"/><rect class="h c" x="-17" y="-12" width="34" height="24" rx="4"/><path class="l c" d="M-17 -8l17 12 17 -12"/><rect class="l c" x="-17" y="-12" width="34" height="24" rx="4"/>', 138, 34)}
    ${G('bandeja', `${ventana(66, 58, '<path class="l t2" d="M8 22h50 M8 34h50 M8 46h36"/>')}`, 218, 24)}
    ${G('nuevo', '<rect class="h c" x="4" y="15" width="58" height="13" rx="3"/><circle class="p c" cx="10" cy="21.5" r="2.4"/>', 218, 24)}`
  return {
    svg, ms: 4200,
    anima: [
      { a: 'origen', pasos: [[0, { transform: 'none' }], [0.05, { transform: 'rotate(-8deg)' }], [0.1, { transform: 'rotate(8deg)' }], [0.15, { transform: 'none' }], [1, { transform: 'none' }]] },
      { a: 'sobre', pasos: [[0, { ...mueve(-80, 28, 'scale(.4)'), opacity: 0 }], [0.14, { ...mueve(-80, 28, 'scale(.4)'), opacity: 0 }], [0.22, ver(1)], [0.36, mueve(-24, 0, 'rotate(-6deg)')], [0.5, mueve(30, 0, 'rotate(4deg)')], [0.64, { ...mueve(86, 22, 'scale(.5)'), opacity: 0 }], [1, ver(0)]] },
      { a: 'nuevo', pasos: [[0, { opacity: 0, transform: 'translateY(-6px)' }], [0.6, { opacity: 0, transform: 'translateY(-6px)' }], [0.7, { opacity: 1, transform: 'none' }], [0.95, ver(1)], [1, ver(0)]] },
    ],
  }
}

/** Un haz que pasa por encima: lo vigilado responde, lo ciego sigue a oscuras. */
function faro({ tipo = 'dominio', cobertura = 'ciego' }: DatosEscena): Escena {
  const clase = cobertura === 'cubierto' ? 'v' : cobertura === 'a-medias' ? 'a' : cobertura === 'ciego' ? 'r' : 'n'
  const vecinos: Tipo[] = (['dominio', 'certificado', 'sitio', 'servicio'] as Tipo[]).filter((t) => t !== tipo).slice(0, 2)
  const caja = (t: Tipo, x: number, a: string, c: string, punteado = false) =>
    G(a, `<rect class="s" x="-20" y="-20" width="40" height="40" rx="9"/><rect data-a="${a}f" class="h ${c}" x="-20" y="-20" width="40" height="40" rx="9"/><rect data-a="${a}b" class="l ${c === 'n' ? 't2' : c}" ${punteado ? 'stroke-dasharray="3 4"' : ''} x="-20" y="-20" width="40" height="40" rx="9"/>${ico(ICONO_TIPO[t], 0, 0, 18, 'l i')}`, x, 48)
  const svg = `
    <g data-a="haz" style="transform-origin:0 50%"><path class="h c" d="M30 48L286 14V82z"/></g>
    ${G('ojo', '<circle class="s" r="13"/><circle class="h c" r="13"/><circle class="l c" r="13"/><circle class="p c" r="4.5"/>', 26, 48)}
    ${caja(vecinos[0]!, 96, 'uno', 'v')}${caja(tipo, 172, 'este', clase, cobertura !== 'cubierto')}${caja(vecinos[1]!, 248, 'dos', 'v')}
    ${cobertura === 'cubierto' ? G('sello', bien(0, 0, 8), 190, 30) : cobertura === 'ciego' ? G('sello', `<circle class="s" r="8"/><circle class="h r" r="8"/>${T('', 0, 3.6, '?', 'x r')}`, 190, 30) : cobertura === 'pausado' ? G('sello', `<circle class="s" r="8"/><circle class="h n" r="8"/><path class="l i" d="M-2.2 -3v6 M2.2 -3v6"/>`, 190, 30) : cobertura === 'a-medias' ? G('sello', `<circle class="s" r="8"/><circle class="h a" r="8"/>${T('', 0, 3.6, '½', 'x a')}`, 190, 30) : ''}
    ${T('pie', 172, 92, '', 'x k')}`
  const responde = (a: string, t: number): Animacion[] => [
    { a, pasos: [[0, { transform: 'none' }], [t, { transform: 'none' }], [t + 0.05, { transform: 'scale(1.1)' }], [t + 0.13, { transform: 'none' }], [1, { transform: 'none' }]] },
    { a: `${a}f`, pasos: [[0, ver(0.35)], [t, ver(0.35)], [t + 0.05, ver(1)], [t + 0.4, ver(0.35)], [1, ver(0.35)]] },
  ]
  return {
    svg, ms: 4200,
    anima: [
      { a: 'haz', pasos: [[0, { transform: 'scaleX(0)', opacity: 0 }], [0.05, { opacity: 0.8 }], [0.5, { transform: 'scaleX(1)', opacity: 0.8 }], [0.72, { transform: 'scaleX(1)', opacity: 0 }], [1, ver(0)]] },
      ...responde('uno', 0.16),
      ...(cobertura === 'cubierto' ? responde('este', 0.32) : []),
      ...(cobertura === 'ciego' ? [{ a: 'este', pasos: [[0, ver(0.5)], [0.3, ver(0.5)], [0.42, ver(0.35)], [0.7, ver(0.5)], [1, ver(0.5)]] as Paso[] }] : []),
      ...(cobertura === 'a-medias' ? [{ a: 'estef', pasos: [[0, ver(0.2)], [0.32, ver(0.2)], [0.38, ver(1)], [0.44, ver(0.4)], [0.5, ver(0.9)], [0.62, ver(0.2)], [1, ver(0.2)]] as Paso[] }] : []),
      { a: 'sello', pasos: [[0, { transform: 'scale(1)' }], [0.38, { transform: 'scale(1)' }], [0.45, { transform: 'scale(1.3)' }], [0.55, { transform: 'scale(1)' }], [1, { transform: 'scale(1)' }]] },
      ...responde('dos', 0.48),
    ],
  }
}

/** El registro oficial dice la fecha de verdad y corrige la anotada. */
function registro(_: DatosEscena): Escena {
  const svg = `
    ${G('libro', '<path class="s" d="M0 -30c-10 -7 -30 -7 -42 -3v58c12 -4 32 -4 42 3c10 -7 30 -7 42 -3v-58c-12 -4 -32 -4 -42 3z"/><path class="f l" d="M0 -30c-10 -7 -30 -7 -42 -3v58c12 -4 32 -4 42 3c10 -7 30 -7 42 -3v-58c-12 -4 -32 -4 -42 3z M0 -30v58"/><path class="l t2" d="M-34 -22c8 -2 18 -2 26 1 M-34 -12c8 -2 18 -2 26 1 M-34 8c8 -2 18 -2 26 1 M8 -21c8 -3 18 -3 26 -1 M8 -11c8 -3 18 -3 26 -1 M8 9c8 -3 18 -3 26 -1"/><path data-a="renglon" class="l c g" d="M-34 -2c8 -2 18 -2 26 1 M8 -1c8 -3 18 -3 26 -1"/>', 62, 54)}
    ${T('', 62, 98, 'registro', 'x')}
    <path class="l t2" stroke-dasharray="2 5" d="M110 52h48"/>${G('sello', '<circle class="h c" r="8"/><circle class="p c" r="3.4"/>', 134, 52)}
    <rect class="s" x="164" y="24" width="118" height="56" rx="9"/><rect class="f l" x="164" y="24" width="118" height="56" rx="9"/>
    ${T('nombre', 174, 41, 'tusitio.com', 'x', 'start')}
    <g data-a="antes">${T('antes', 174, 63, '', 'x', 'start')}</g>
    <g data-a="real">${T('fecha', 174, 65, '', 'x k xm', 'start')}</g>
    ${G('ok', bien(0, 0, 9), 278, 27)}`
  return {
    svg, ms: 4800,
    anima: [
      { a: 'renglon', pasos: [[0, { strokeDasharray: '0 60', opacity: 1 }], [0.2, { strokeDasharray: '60 0', opacity: 1 }], [1, { strokeDasharray: '60 0', opacity: 1 }]] },
      { a: 'sello', pasos: [[0, { ...mueve(-26), opacity: 0 }], [0.2, { ...mueve(-26), opacity: 0 }], [0.26, ver(1)], [0.44, { ...mueve(26), opacity: 1 }], [0.48, ver(0)], [1, ver(0)]] },
      { a: 'real', pasos: [[0, { opacity: 0, transform: 'translateY(7px)' }], [0.46, { opacity: 0, transform: 'translateY(7px)' }], [0.56, { opacity: 1, transform: 'none' }], [0.96, ver(1)], [1, ver(0)]] },
      { a: 'antes', pasos: [[0, ver(1)], [0.44, ver(1)], [0.5, { opacity: 0, transform: 'translateY(-7px)' }], [1, ver(0)]] },
      { a: 'ok', pasos: [[0, { opacity: 0, transform: 'scale(.4)' }], [0.56, { opacity: 0, transform: 'scale(.4)' }], [0.64, { opacity: 1, transform: 'scale(1.25)' }], [0.7, { transform: 'scale(1)' }], [0.96, ver(1)], [1, ver(0)]] },
    ],
  }
}

export const ESCENAS = { dominio, certificado, sitio, servicio, llave, cobro, hito, seguimiento, umbral, lejos, pasado, renueva, tiempo, falla, celular: avisoCelular, correo, faro, registro } as const
export type NombreEscena = keyof typeof ESCENAS

const SUAVE = 'cubic-bezier(.45,.05,.25,1)'

/** Dibuja la escena y la pone a andar. Devuelve cómo apagarla. */
export function montarEscena(hueco: HTMLElement, nombre: NombreEscena, datos: DatosEscena = {}): () => void {
  const e = ESCENAS[nombre](datos)
  hueco.innerHTML = `<svg class="ez" viewBox="0 0 296 104" aria-hidden="true" focusable="false">${e.svg}</svg>`
  for (const [id, texto] of Object.entries(datos.textos ?? {})) for (const t of hueco.querySelectorAll(`[data-t="${id}"]`)) t.textContent = texto
  if (reducido()) return () => {}
  const vivas = e.anima.flatMap(({ a, pasos, ms }) => {
    const el = hueco.querySelector(`[data-a="${a}"]`)
    return el ? [el.animate(pasos.map(([offset, k]) => ({ easing: SUAVE, ...k, offset })), { duration: ms ?? e.ms, iterations: Infinity })] : []
  })
  return () => vivas.forEach((v) => v.cancel())
}
