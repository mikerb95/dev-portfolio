// 1.024 equipos en la pantalla. Cada señal apaga a los que no la comparten
// contigo, y se ve que no hace falta ninguna señal "grave": seis de las más
// inocentes ya te dejan a ti solo.
//
// No mide nada. Antes de aceptar usa un equipo de ejemplo y lo dice; después lee
// qué señales YA muestra la página.

import type { Locale } from '../../../i18n/config'
import { formatNumber } from '../../../i18n/format'
import { alCambiarTema, paleta } from '../../tema'
import { PERSONAS, SENALES, bastan, quedan, seParece, type ClaveSenal } from './senales'
import { alElegir, lienzo, taller } from './taller'

const YO = 191

const T = {
  es: {
    nombres: {
      touch: 'Toque', deviceMemory: 'Memoria', platform: 'Sistema', languages: 'Idiomas', hwConcurrency: 'Núcleos', timezone: 'Zona horaria',
      ua: 'Navegador', screen: 'Pantalla', audio: 'Audio', webgl: 'Gráficos', fonts: 'Fuentes', canvas: 'Canvas',
    } satisfies Record<ClaveSenal, string>,
    ejemplo: 'Ejemplo con un equipo cualquiera',
    propio: 'Con las señales que ya mostró esta página',
    todos: (n: string) => `${n} equipos. Uno es el tuyo.`,
    van: (k: number, q: string, n: string) => `${k === 1 ? '1 señal' : `${k} señales`}: quedan ${q} de ${n}`,
    solo: (k: number, n: number) => `Con ${k} de ${n} señales ya no queda nadie más`,
    varios: (n: number, q: string) => `Con tus ${n} señales quedan ${q} iguales a ti`,
    una: (s: string, q: string, n: string) => `Solo por ${s.toLowerCase()}: quedan ${q} de ${n}`,
    grupo: 'Prueba cada señal por separado',
  },
  en: {
    nombres: {
      touch: 'Touch', deviceMemory: 'Memory', platform: 'System', languages: 'Languages', hwConcurrency: 'Cores', timezone: 'Time zone',
      ua: 'Browser', screen: 'Screen', audio: 'Audio', webgl: 'Graphics', fonts: 'Fonts', canvas: 'Canvas',
    } satisfies Record<ClaveSenal, string>,
    ejemplo: 'Example with a made-up device',
    propio: 'With the signals this page already showed',
    todos: (n: string) => `${n} devices. One is yours.`,
    van: (k: number, q: string, n: string) => `${k === 1 ? '1 signal' : `${k} signals`}: ${q} of ${n} left`,
    solo: (k: number, n: number) => `With ${k} of ${n} signals nobody else is left`,
    varios: (n: number, q: string) => `With your ${n} signals, ${q} look just like you`,
    una: (s: string, q: string, n: string) => `By ${s.toLowerCase()} alone: ${q} of ${n} left`,
    grupo: 'Try each signal on its own',
  },
}

/** Qué señales enseña ya la página, o null si la persona no ha aceptado. */
function yaMostradas(): Set<string> | null {
  const enSala = [...document.querySelectorAll<HTMLElement>('#signals [data-senal]')].filter((f) => f.dataset.bits !== '0').map((f) => f.dataset.senal!)
  if (enSala.length) return new Set(enSala)
  const acepto = document.querySelector<HTMLInputElement>('#consent')?.checked
  const enEntrada = [...document.querySelectorAll<HTMLElement>('[data-libro] [data-leida]')].map((f) => f.dataset.clave!)
  return acepto && enEntrada.length ? new Set(enEntrada) : null
}

export function montarMultitud(host: HTMLElement, idioma: Locale): () => void {
  const t = T[idioma]
  const tl = taller()
  const mostradas = yaMostradas()
  const senales = SENALES.filter((s) => !mostradas || mostradas.has(s.clave))
  const num = (n: number) => formatNumber(n, idioma)
  // Dónde empieza cada señal dentro del código de cada persona.
  const inicio = senales.map((_, i) => senales.slice(0, i).reduce((a, s) => a + s.bits, 0))

  host.innerHTML = `<div class="ax-multitud">
    <p class="ax-origen">${mostradas ? t.propio : t.ejemplo}</p>
    <canvas aria-hidden="true"></canvas>
    <p class="ax-dice" aria-live="polite"></p>
    <div class="ax-fichitas" role="group" aria-label="${t.grupo}">${senales
      .map((s, i) => `<button type="button" data-i="${i}" aria-pressed="false">${t.nombres[s.clave]}</button>`)
      .join('')}</div></div>`
  const c = host.querySelector('canvas')!
  const dice = host.querySelector<HTMLElement>('.ax-dice')!
  const botones = [...host.querySelectorAll<HTMLElement>('.ax-fichitas button')]

  // Un girasol aplastado: los puntos quedan parejos y ninguno parece especial.
  const ang = Math.PI * (3 - Math.sqrt(5))
  const puntos = Array.from({ length: PERSONAS }, (_, i) => {
    const r = Math.sqrt((i + 0.5) / PERSONAS)
    return { x: 0.5 + r * 0.485 * Math.cos(i * ang), y: 0.5 + r * 0.47 * Math.sin(i * ang) }
  })
  const vista = new Float32Array(PERSONAS).fill(1)
  const meta = new Float32Array(PERSONAS).fill(1)
  let marco = 0
  let onda = 1

  function pintar() {
    marco = 0
    const l = lienzo(c)
    if (!l) return
    const { g, w, h } = l
    const p = paleta()
    let sigue = false
    for (let i = 0; i < PERSONAS; i++) {
      const d = meta[i] - vista[i]
      if (Math.abs(d) > 0.01 && !tl.quieto) {
        vista[i] += d * 0.13
        sigue = true
      } else vista[i] = meta[i]
      if (i === YO) continue
      g.fillStyle = `rgba(${p.rgb.tinta100}, ${0.13 + vista[i] * 0.72})`
      g.beginPath()
      g.arc(puntos[i].x * w, puntos[i].y * h, 0.75 + vista[i] * 0.85, 0, 7)
      g.fill()
    }
    const x = puntos[YO].x * w
    const y = puntos[YO].y * h
    if (onda < 1 && !tl.quieto) {
      onda += 0.022
      sigue = true
      g.strokeStyle = `rgba(${p.rgb.cian}, ${Math.max(0, 1 - onda)})`
      g.lineWidth = 1.6
      g.beginPath()
      g.arc(x, y, 5 + onda * 30, 0, 7)
      g.stroke()
    }
    g.fillStyle = p.cian
    g.beginPath()
    g.arc(x, y, 4, 0, 7)
    g.fill()
    if (sigue) pedir()
  }
  const pedir = () => {
    if (!marco && !tl.signal.aborted) marco = requestAnimationFrame(pintar)
  }

  /** Deja encendidos a los que comparten con `YO` los bits de `desde` en adelante. */
  function dejar(desde: number, bits: number) {
    for (let i = 0; i < PERSONAS; i++) meta[i] = seParece(i, YO, desde, bits) ? 1 : 0
    pedir()
  }
  const marcar = (hasta: number, sola = false) => botones.forEach((b, i) => b.setAttribute('aria-pressed', String(sola ? i === hasta : i <= hasta)))

  const fin = bastan(senales.map((s) => s.bits)) ?? senales.length
  function acumular(k: number) {
    const bits = senales.slice(0, k).reduce((a, s) => a + s.bits, 0)
    dejar(0, bits)
    marcar(k - 1)
    const q = quedan(bits)
    if (k < fin) dice.textContent = k ? t.van(k, num(q), num(PERSONAS)) : t.todos(num(PERSONAS))
    else {
      dice.textContent = q === 1 ? t.solo(fin, senales.length) : t.varios(senales.length, num(q))
      onda = 0
    }
  }

  // Sin nadie tocándolo, cuenta la historia una vez.
  if (tl.quieto) acumular(fin)
  else {
    acumular(0)
    for (let k = 1; k <= fin; k++) tl.luego(500 + k * 850, () => acumular(k))
  }

  alElegir(host, '.ax-fichitas button', tl, (b) => {
    tl.parar()
    const i = Number(b.dataset.i)
    dejar(inicio[i], senales[i].bits)
    marcar(i, true)
    dice.textContent = t.una(t.nombres[senales[i].clave], num(quedan(senales[i].bits)), num(PERSONAS))
  })
  const sinTema = alCambiarTema(pedir)
  const ro = new ResizeObserver(pedir)
  ro.observe(c)
  return () => {
    tl.cerrar()
    ro.disconnect()
    sinTema()
    cancelAnimationFrame(marco)
  }
}
