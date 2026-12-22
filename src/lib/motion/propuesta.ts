// Motion de /propuesta/capacitacion-ia. La página se comporta como la sesión que
// ofrece: la portada es una sala que corre en bucle y cada paso de Laura ocurre
// cuando se llega a él.
//
// El servidor deja todo en su estado final. Aquí cada escena es una timeline que
// arranca en su estado inicial, corre UNA vez al entrar en pantalla y se queda
// terminada, para que se pueda leer con calma; al salir del todo se rebobina.
// Solo la portada repite.
//
// Módulo solo de navegador.

import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { SplitText } from 'gsap/SplitText'
import { montarLanding } from './landing'
import { armarOdometro } from './odometro'
import { conteos, type Voto } from './propuesta-guion'

type TL = gsap.core.Timeline

const $ = <T extends Element = HTMLElement>(el: ParentNode, sel: string) => el.querySelector<T>(sel)!
const $$ = <T extends Element = HTMLElement>(el: ParentNode, sel: string) => Array.from(el.querySelectorAll<T>(sel))
const letras = (el: Element) => new SplitText(el, { type: 'words,chars' }).chars
const palabras = (el: Element) => new SplitText(el, { type: 'words' }).words

/** Trazo SVG que se dibuja. `pathLength` evita medir cada curva. */
function trazar(tl: TL, el: SVGElement, duration: number, en: gsap.Position) {
  el.setAttribute('pathLength', '1')
  tl.fromTo(el, { strokeDasharray: '1 1', strokeDashoffset: 1, opacity: 0 }, { strokeDashoffset: 0, duration, ease: 'power2.inOut' }, en)
  tl.to(el, { opacity: 1, duration: 0.05 }, '<')
}

/** El dedo: aparece grande, aprieta y se va. */
function tocar(tl: TL, el: HTMLElement, en: gsap.Position) {
  tl.fromTo(el, { opacity: 0, scale: 1.7 }, { opacity: 1, scale: 0.8, duration: 0.32, ease: 'power2.in' }, en)
  // '>' es el final del gesto; sin posición se iría al final de toda la escena.
  tl.to(el, { opacity: 0, scale: 1.5, duration: 0.45, ease: 'power2.out' }, '>')
}

/** Porcentaje escrito y largo de la barra, siempre juntos. */
function llenar(tl: TL, li: HTMLElement, de: number, a: number, duration: number, en: gsap.Position) {
  const cifra = $(li, '.cifra')
  const v = { n: de }
  tl.fromTo(v, { n: de }, { n: a, duration, ease: 'power3.out', onUpdate: () => void (cifra.textContent = `${Math.round(v.n)}\u00a0%`) }, en)
  tl.fromTo($(li, 'i'), { '--valor': `${de}%` }, { '--valor': `${a}%`, duration, ease: 'power3.out' }, '<')
}

const pulsoFlecha = (tl: TL, el: ParentNode, en: gsap.Position) => $$<SVGElement>(el, '.flecha path').forEach((f) => trazar(tl, f, 0.4, en))

// ── Los pasos de Laura ─────────────────────────────────────────────────────

const ESCENAS: Record<string, (el: HTMLElement, tl: TL) => void> = {
  partes(el, tl) {
    tl.from($(el, '.pantalla'), { y: 26, opacity: 0, duration: 0.8, ease: 'expo.out' }, 0)
    tl.from($(el, '.celular'), { x: 40, rotation: 3, opacity: 0, duration: 0.9, ease: 'expo.out' }, 0.2)
  },

  entrada(el, tl) {
    const lectura = $(el, '.lectura')
    tl.fromTo(lectura, { y: 0, opacity: 0 }, { opacity: 1, duration: 0.2 }, 0.2)
      .to(lectura, { y: 100, duration: 0.75, ease: 'sine.inOut' }, 0.25)
      .to(lectura, { y: 0, duration: 0.75, ease: 'sine.inOut' })
      .to(lectura, { opacity: 0, duration: 0.2 })
      .fromTo($(el, '.codigo'), { scale: 1 }, { scale: 1.06, duration: 0.14, yoyo: true, repeat: 1 }, '<')
    pulsoFlecha(tl, el, 1.75)
    tl.from($(el, '.celular .marco'), { y: 14, opacity: 0.25, duration: 0.5, ease: 'expo.out' }, 1.8)
    $$(el, '.registro div').forEach((campo, i) => {
      tl.fromTo(campo, { boxShadow: '0 0 0 0px #00f2ff' }, { boxShadow: '0 0 0 2px #00f2ff', duration: 0.12 }, i ? '>0.05' : 2.2)
      tl.from(letras($(campo, 'dd')), { opacity: 0, duration: 0.01, stagger: 0.055 }, '>')
      tl.to(campo, { boxShadow: '0 0 0 0px #00f2ff', duration: 0.12 }, '>0.08')
    })
    tl.from($(el, '.boton-dibujo'), { opacity: 0.3, duration: 0.25 }, '>')
    tocar(tl, $(el, '.toque'), '>0.1')
    tl.fromTo($(el, '.boton-dibujo'), { scale: 1 }, { scale: 0.94, duration: 0.1, yoyo: true, repeat: 1 }, '<-0.05')
  },

  tema(el, tl) {
    const svg = $<SVGElement>(el, '.resumir svg')
    tl.from($$(svg, '.papel rect'), { y: -46, opacity: 0, duration: 0.45, stagger: 0.13, ease: 'back.out(1.4)' }, 0.1)
    trazar(tl, $(svg, '.renglones'), 0.8, 0.6)
    trazar(tl, $(svg, '.hacia'), 0.5, 1.35)
    tl.from($(svg, '.idea'), { scale: 0, transformOrigin: 'center', duration: 0.5, ease: 'back.out(1.8)' }, 1.7)
    trazar(tl, $(svg, '.puntos-idea'), 0.4, 2)
    trazar(tl, $(svg, '.renglones-idea'), 0.6, 2.05)
    tl.from($$(el, '.resumir p'), { opacity: 0, y: 8, duration: 0.4, stagger: 1.2 }, 0.7)
    $$(el, '.celular').forEach((cel, i) => {
      const t = 2.5 + i * 0.35
      tl.from($(cel, '.inicial'), { scale: 0, duration: 0.45, ease: 'back.out(2.2)' }, t)
      const texto = $$(cel, '.marco > p').at(-1)!
      tl.from(palabras(texto), { opacity: 0, y: 6, duration: 0.3, stagger: 0.06 }, t + 0.25)
    })
  },

  respuesta(el, tl) {
    const elegida = $(el, '.elegida')
    const [uso, reviso] = $$(el, '.barras li')
    tl.set(elegida, { attr: { 'data-espera': '1' } }, 0)
    tl.from($$(el, '.respuestas li'), { x: -14, opacity: 0, duration: 0.4, stagger: 0.12, ease: 'expo.out' }, 0.2)
    tocar(tl, $(el, '.toque'), 1)
    tl.set(elegida, { attr: { 'data-espera': '0' } }, 1.3)
    tl.fromTo(elegida, { scale: 1 }, { scale: 0.95, duration: 0.1, yoyo: true, repeat: 1 }, 1.28)
    pulsoFlecha(tl, el, 1.6)
    llenar(tl, uso, 0, 25, 1.1, 1.9)
    llenar(tl, reviso, 0, 75, 1.4, 1.95)
    tl.from($(reviso, 'svg'), { scale: 0, rotation: -40, duration: 0.5, ease: 'back.out(2.4)' }, 3.35)
    tl.from(palabras($(el, '.nota-pantalla')), { opacity: 0, y: 7, duration: 0.3, stagger: 0.07 }, 3.6)
  },

  correccion(el, tl) {
    tl.from(letras($(el, '.escrito')), { opacity: 0, duration: 0.01, stagger: 0.035 }, 0.3)
    tocar(tl, $(el, '.toque'), '>0.15')
    tl.fromTo($(el, '.boton-dibujo'), { scale: 1 }, { scale: 0.94, duration: 0.1, yoyo: true, repeat: 1 }, '<-0.05')
    pulsoFlecha(tl, el, '>')
    $$(el, '.revision li').forEach((li, i) => {
      tl.from($(li, 'span'), { opacity: 0, x: -10, duration: 0.3 }, i ? '>0.05' : '>0.1')
      tl.from($(li, 'b'), { opacity: 0, scale: 0.3, duration: 0.4, ease: 'back.out(2.2)' }, '>-0.05')
    })
    const mejorada = $(el, '.mejorada')
    tl.from(mejorada, { opacity: 0, y: 16, duration: 0.45, ease: 'expo.out' }, '>0.1')
    tl.from(palabras($(mejorada, 'span')), { opacity: 0, filter: 'blur(5px)', duration: 0.35, stagger: 0.06 }, '>-0.15')
  },

  cierre(el, tl) {
    const [antes, despues] = $$(el, '.avance dd')
    const contar = (dd: HTMLElement, de: number, a: number, dur: number, en: number) => {
      const v = { n: de }
      tl.fromTo(v, { n: de }, { n: a, duration: dur, ease: 'power2.out', onUpdate: () => void (dd.textContent = `${Math.round(v.n)}\u00a0%`) }, en)
    }
    contar(antes, 0, 40, 0.9, 0.2)
    pulsoFlecha(tl, el, 1.1)
    tl.from(despues.parentElement!, { opacity: 0, duration: 0.2 }, 1.3)
    contar(despues, 40, 90, 1.2, 1.3)
    const barras = $$(el, '.por-pregunta li')
    barras.forEach((li, i) => {
      const fin = li.style.getPropertyValue('--valor')
      tl.fromTo(li, { '--valor': '0%' }, { '--valor': fin, duration: 0.7, ease: 'back.out(1.3)' }, 1.7 + i * 0.14)
    })
    tl.fromTo($(el, '.repasar'), { y: 0 }, { y: -7, duration: 0.18, yoyo: true, repeat: 3, ease: 'sine.out' }, 3.1)
    tl.from($$(el, '.cierre p').at(-1)!, { opacity: 0, y: 8, duration: 0.4 }, 3.2)
  },
}

/** Todas las que corren una vez, para poder terminarlas al imprimir. */
const escenas: TL[] = []

/** Corre la timeline al entrar y la rebobina cuando ya no se ve nada. */
function alVer(el: Element, tl: TL, parte = 0.7) {
  escenas.push(tl)
  let corriendo = false
  const io = new IntersectionObserver(
    ([e]) => {
      // Más alta que la ventana, nunca llega a verse esa parte: basta con que ocupe media pantalla.
      const suficiente = e.intersectionRatio >= parte || e.intersectionRect.height >= innerHeight * 0.5
      if (!corriendo && e.isIntersecting && suficiente) {
        corriendo = true
        tl.restart()
      } else if (corriendo && !e.isIntersecting) {
        corriendo = false
        tl.pause(0)
      }
    },
    { threshold: [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, parte] },
  )
  io.observe(el)
}

// ── La sala de la portada ──────────────────────────────────────────────────

function guionSala(sala: HTMLElement): TL {
  const escenario = $(sala, '.escenario')
  const [tema, voto] = [$(sala, '[data-toma="tema"]'), $(sala, '[data-toma="voto"]')]
  const puestos = $$(sala, '[data-puesto]')
  const fases = $$(sala, '[data-fase]')
  const [uso, reviso] = $$(voto, '.barras li')
  const cuenta = $(voto, '[data-respondieron]')
  const visto = $(reviso, 'svg')
  const porque = $(voto, '[data-porque]')
  const estados = conteos(puestos.map((p) => p.dataset.voto as Voto))

  /** Centro de un elemento medido desde su puesto (que no se transforma). */
  const desde = (el: Element, puesto: Element, x = 0.5) => {
    const a = el.getBoundingClientRect()
    const b = puesto.getBoundingClientRect()
    return { x: a.left - b.left + a.width * x, y: a.top - b.top + a.height / 2 }
  }
  const fase = (i: number, dur: number, en: number) => {
    tl.call(() => fases.forEach((f, k) => f.classList.toggle('activa', k === i)), [], en)
    tl.fromTo($(fases[i], '[data-avance]'), { scaleX: 0, transformOrigin: 'left' }, { scaleX: 1, duration: dur, ease: 'none' }, en)
  }

  const tl = gsap.timeline({ paused: true, repeat: -1 })
  const sinElegir = () => puestos.forEach((p) => $$(p, '.opcion').forEach((o) => o.classList.remove('elegida')))

  // Punto de partida de cada vuelta.
  tl.call(sinElegir, [], 0)
  tl.set($$(sala, '[data-avance]'), { scaleX: 0 }, 0)
  tl.set(tema, { autoAlpha: 1, clipPath: 'inset(0% 0% 0% 0%)' }, 0).set(voto, { autoAlpha: 0 }, 0)
  tl.set($$(sala, '.capa-espera'), { autoAlpha: 1 }, 0).set($$(sala, '.capa-tema'), { autoAlpha: 0, x: 0 }, 0).set($$(sala, '.capa-voto'), { autoAlpha: 0, x: 0 }, 0)
  tl.fromTo(escenario, { opacity: 0 }, { opacity: 1, duration: 0.4 }, 0)

  // 1. Se explica un tema: el lector recorre el documento y salen tres ideas.
  fase(0, 6.4, 0)
  tl.from($$(tema, '[data-papel]'), { y: -60, opacity: 0, duration: 0.5, stagger: 0.09, ease: 'back.out(1.3)' }, 0.15)
  tl.from($$(tema, '[data-linea]'), { scaleX: 0, transformOrigin: 'left center', duration: 0.35, stagger: 0.05 }, 0.6)
  const lector = $(tema, '[data-lector]')
  tl.fromTo(lector, { y: -8, opacity: 0 }, { opacity: 1, duration: 0.2 }, 1.2)
    .to(lector, { y: 118, duration: 2.1, ease: 'none' }, 1.3)
    .to(lector, { opacity: 0, duration: 0.25 }, 3.4)
  $$(tema, '[data-linea].clave').forEach((l, i) => {
    tl.fromTo(l, { strokeWidth: 4 }, { strokeWidth: 8, duration: 0.18, yoyo: true, repeat: 1 }, 1.55 + i * 0.72)
    const t = 1.75 + i * 0.72
    tl.from($$(tema, '[data-idea]')[i], { x: -34, opacity: 0, duration: 0.5, ease: 'back.out(1.5)' }, t + 0.42)
  })
  $$(tema, '[data-grano]').forEach((g, i) => {
    tl.fromTo(g, { x: 0, opacity: 0 }, { x: 94, duration: 0.7, ease: 'power1.in', repeat: 1, repeatDelay: 0.3 }, 1.7 + i * 0.2)
    tl.fromTo(g, { opacity: 0 }, { opacity: 1, duration: 0.15 }, 1.7 + i * 0.2).to(g, { opacity: 0, duration: 0.15 }, 3.35 + i * 0.1)
  })
  tl.from($$(tema, '.pies span'), { opacity: 0, y: 8, duration: 0.4, stagger: 1.8 }, 0.9)

  // La pantalla les habla a los celulares: cada uno recibe lo de su área.
  puestos.forEach((p, i) => {
    const t = 3.5 + i * 0.22
    const senal = $(p, '[data-senal]')
    const globo = $(p, '[data-globo]')
    const de = desde($(tema, 'svg'), p)
    const a = desde(globo, p)
    tl.set(senal, { ...de, scale: 1 }, t - 0.02)
    tl.fromTo(senal, { opacity: 0 }, { opacity: 1, duration: 0.12 }, t)
    tl.to(senal, { x: a.x, duration: 0.6, ease: 'power2.inOut' }, t).to(senal, { y: a.y, duration: 0.6, ease: 'power1.in' }, t)
    tl.to(senal, { opacity: 0, scale: 2.6, duration: 0.25 }, t + 0.58)
    tl.to($(p, '.capa-espera'), { autoAlpha: 0, duration: 0.2 }, t + 0.35)
    tl.to($(p, '.capa-tema'), { autoAlpha: 1, duration: 0.2 }, t + 0.5)
    tl.fromTo(globo, { scale: 0.6, transformOrigin: 'left top' }, { scale: 1, duration: 0.5, ease: 'back.out(1.9)' }, t + 0.52)
  })

  // 2. Cada quien responde.
  const T = 6.6
  fase(1, 5, T)
  tl.to(tema, { clipPath: 'inset(0% 0% 0% 100%)', duration: 0.6, ease: 'expo.inOut' }, T - 0.2).set(tema, { autoAlpha: 0 }, T + 0.42)
  tl.set(voto, { autoAlpha: 1 }, T).fromTo(voto, { clipPath: 'inset(0% 100% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.6, ease: 'expo.inOut' }, T)
  tl.set(cuenta, { textContent: '0' }, T).set([visto, porque], { opacity: 0 }, T)
  tl.to($$(sala, '.capa-tema'), { x: -24, autoAlpha: 0, duration: 0.3, stagger: 0.05 }, T + 0.1)
  tl.fromTo($$(sala, '.capa-voto'), { x: 24, autoAlpha: 0 }, { x: 0, autoAlpha: 1, duration: 0.45, stagger: 0.05, ease: 'expo.out' }, T + 0.35)
  llenar(tl, uso, 0, 0, 0.01, T)
  llenar(tl, reviso, 0, 0, 0.01, T)
  puestos.forEach((p, i) => {
    const t = T + 1.3 + i * 0.85
    const elegida = p.dataset.voto as Voto
    const opcion = $(p, `[data-opcion="${elegida}"]`)
    const barra = elegida === 'uso' ? uso : reviso
    const toque = $(p, '[data-toque]')
    const senal = $(p, '[data-senal]')
    const de = desde(opcion, p, 0.7)
    const a = desde($(barra, 'i'), p, estados[i + 1][elegida] / 100)
    tl.set(toque, de, t - 0.02)
    tocar(tl, toque, t)
    tl.call(() => opcion.classList.add('elegida'), [], t + 0.3)
    tl.set(senal, { ...de, scale: 1 }, t + 0.32)
    tl.to(senal, { opacity: 1, duration: 0.1 }, t + 0.34)
    tl.to(senal, { x: a.x, duration: 0.6, ease: 'power2.inOut' }, t + 0.36).to(senal, { y: a.y, duration: 0.6, ease: 'power2.out' }, t + 0.36)
    tl.to(senal, { opacity: 0, scale: 2.4, duration: 0.25 }, t + 0.94)
    tl.set(cuenta, { textContent: String(estados[i + 1].respondieron) }, t + 0.94)
    llenar(tl, uso, estados[i].uso, estados[i + 1].uso, 0.6, t + 0.94)
    llenar(tl, reviso, estados[i].reviso, estados[i + 1].reviso, 0.6, t + 0.94)
  })

  // 3. Se ve el resultado y se explica.
  const R = T + 5.6
  fase(2, 4.6, R)
  tl.fromTo(visto, { scale: 0, rotation: -40, opacity: 1 }, { scale: 1, rotation: 0, duration: 0.55, ease: 'back.out(2.4)' }, R + 0.1)
  tl.fromTo($(reviso, 'i'), { scaleY: 1 }, { scaleY: 1.5, duration: 0.2, yoyo: true, repeat: 1 }, R + 0.15)
  tl.fromTo(porque, { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.5, ease: 'back.out(1.6)' }, R + 0.55)
  tl.to(escenario, { opacity: 0, duration: 0.45 }, R + 4.7)
  return tl
}

/** Corre solo a la vista, y se vuelve a medir si cambia el ancho. */
function montarSala(sala: HTMLElement) {
  let tl = guionSala(sala)
  let visible = false
  const seguir = () => (visible && !document.hidden ? tl.play() : tl.pause())
  new IntersectionObserver(
    ([e]) => {
      visible = e.isIntersecting
      seguir()
    },
    { threshold: 0.15 },
  ).observe(sala)
  document.addEventListener('visibilitychange', seguir)

  let ancho = sala.clientWidth
  let espera = 0
  new ResizeObserver(() => {
    if (sala.clientWidth === ancho) return
    ancho = sala.clientWidth
    clearTimeout(espera)
    espera = window.setTimeout(() => {
      const t = tl.time()
      tl.pause(0).kill()
      tl = guionSala(sala)
      tl.time(t)
      seguir()
    }, 200)
  }).observe(sala)
}

// ── Lo demás ───────────────────────────────────────────────────────────────

function montarEtapas(lista: HTMLElement) {
  const tl = gsap.timeline({ paused: true })
  $$(lista, 'li').forEach((li, i) => {
    const t = i * 0.6
    tl.from($(li, '.numero'), { scale: 0, rotation: -25, duration: 0.55, ease: 'back.out(2)' }, t)
    tl.from($$(li, 'h3, p'), { opacity: 0, y: 14, duration: 0.5, stagger: 0.08, ease: 'expo.out' }, t + 0.1)
    if (li.nextElementSibling) {
      tl.fromTo(li, { '--trazo': 0 }, { '--trazo': 1, duration: 0.6, ease: 'power1.inOut' }, t + 0.25)
      tl.fromTo(li, { '--chispa': 0 }, { '--chispa': 1, duration: 0.08 }, t + 0.22)
      tl.to(li, { '--chispa': 0, duration: 0.2 }, t + 0.8)
    }
  })
  alVer(lista, tl, 0.3)
}

function montarPrograma(lista: HTMLElement) {
  $$(lista, ':scope > li').forEach((li) => {
    const tl = gsap.timeline({ paused: true })
    tl.from($(li, '.cuadro'), { scale: 0, rotation: -90, duration: 0.7, ease: 'back.out(1.7)' }, 0)
    tl.from($$(li, '.cual, h3'), { opacity: 0, x: -14, duration: 0.45, stagger: 0.08, ease: 'expo.out' }, 0.15)
    tl.from($$(li, '.puntos li'), { opacity: 0, x: -18, duration: 0.5, stagger: 0.13, ease: 'expo.out' }, 0.35)
    tl.from($(li, '.resultado'), { opacity: 0, y: 20, duration: 0.6, ease: 'expo.out' }, 0.5)
    alVer(li, tl, 0.25)
  })
}

function montarOpciones(lista: HTMLElement) {
  $$(lista, ':scope > li').forEach((li, i) => {
    const tl = gsap.timeline({ paused: true })
    tl.from($$(li, '.bloques span'), { scaleX: 0, transformOrigin: 'left', duration: 0.4, stagger: 0.16, ease: 'expo.out' }, 0.1 + i * 0.15)
    const sello = li.querySelector('.sello')
    if (sello) tl.from(sello, { scale: 0, rotation: -14, duration: 0.6, ease: 'back.out(2.2)' }, 0.9)
    // Cada dígito avanza seis puestos hasta el suyo. Si saliera de cero, el primer
    // instante diría "$000.000", que se lee como un precio.
    $$(li, '[data-valor]').forEach((dd, k) => {
      // Escondido hasta que rueda: quieto a mitad de camino sería otro precio.
      tl.fromTo(dd, { opacity: 0 }, { opacity: 1, duration: 0.25 }, 0.25 + i * 0.15 + k * 0.12)
      armarOdometro(dd).forEach(({ tira, digito }, j) => {
        const en = (n: number) => (-n / 20) * 100
        tl.fromTo(tira, { yPercent: en(4 + digito) }, { yPercent: en(10 + digito), duration: 1.1 + j * 0.12, ease: 'expo.out' }, 0.25 + i * 0.15 + k * 0.12)
      })
    })
    alVer(li, tl, 0.6)
  })
}

/** Al imprimir desde el navegador, todo se lleva a su estado final. */
function prepararImpresion() {
  window.addEventListener('beforeprint', () => {
    escenas.forEach((tl) => tl.pause().progress(1))
    ScrollTrigger.getAll().forEach((st) => st.animation?.progress(1))
    $$(document, '[data-valor][aria-label]').forEach((el) => {
      el.textContent = el.getAttribute('aria-label')
      el.removeAttribute('aria-label')
    })
  })
}

export async function montarPropuesta() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  // Los titulares se parten por renglones y las señales se miden en píxeles: con
  // la letra de respaldo las dos cosas saldrían corridas.
  await document.fonts.ready
  gsap.config({ nullTargetWarn: false }) // esta página no usa todas las piezas de montarLanding
  montarLanding()

  const intentar = (el: HTMLElement, montar: () => void) => {
    // Si una pieza falla, se queda quieta y completa; las demás siguen.
    try {
      montar()
    } catch (err) {
      console.warn('[propuesta] una animación no se montó', err)
      gsap.set([el, ...$$(el, '*')], { clearProps: 'all' })
    }
  }

  const sala = document.querySelector<HTMLElement>('.sala')
  if (sala) intentar(sala, () => montarSala(sala))

  $$(document, '[data-escena]').forEach((el) =>
    intentar(el, () => {
      const tl = gsap.timeline({ paused: true })
      ESCENAS[el.dataset.escena!](el, tl)
      alVer(el, tl)
    }),
  )
  for (const [sel, montar] of [
    ['[data-etapas]', montarEtapas],
    ['[data-programa]', montarPrograma],
    ['[data-opciones]', montarOpciones],
  ] as const) {
    const el = document.querySelector<HTMLElement>(sel)
    if (el) intentar(el, () => montar(el))
  }

  const io = new IntersectionObserver((es) => es.forEach((e) => e.target.classList.toggle('viva', e.isIntersecting)), { threshold: 0.2 })
  document.querySelectorAll('[data-mini]').forEach((el) => io.observe(el))

  prepararImpresion()
}
