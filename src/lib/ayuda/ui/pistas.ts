// Las fichas que explican un término al pasar el cursor, al enfocarlo con el
// teclado o al tocarlo. Una sola abierta a la vez.
//
// La ficha se inserta junto a su término y no al final del documento: así el
// tabulador entra en ella en orden, y si el término está en una ventana modal,
// la ficha también. Se dibuja encima de todo porque es un `popover`.
//
// Solo navegador.

import type { ContextoAyuda, Datos, Pista } from '../../../data/ayuda/tipos'
import { montarEscena, type EscenaMontada } from '../../motion/ayuda/escenas'
import { ANGOSTO, enPaso, ubicarFicha } from '../geometria'
import { recorridosPara } from '../logica'
import { textosAyuda } from '../textos'
import { cargarAyuda } from './cargar'
import { caja, esc, icono, reducido, traer } from './dom'

/** Lo justo para no abrir fichas al cruzar la página con el cursor. */
const ABRIR_MS = 130
const CERRAR_MS = 200
/** Holgado: en un aparato lento, dos avisos de desplazamiento llegan muy separados. */
const LLEGAR_MS = 450

export type Gesto = { el: HTMLElement; tipo: string; puntero: string }
type Abierta = { el: HTMLElement; ficha: HTMLElement; fija: boolean; escena: EscenaMontada | null; resaltada: Element | null; top: number; llegando: boolean }

export async function montarPistas(c: ContextoAyuda, ultimoGesto: () => Gesto | null): Promise<void> {
  const ayuda = await cargarAyuda(c)
  const T = textosAyuda(c.idioma)
  const conRecorrido = c.soloPistas ? new Set<string>() : new Set(recorridosPara(ayuda.recorridos, c).map((r) => r.id))
  let abierta: Abierta | null = null
  let espera = 0
  let salida = 0
  let llegada = 0

  const datosDe = (el: HTMLElement, p: Pista): Datos => {
    let d: Datos = {}
    try {
      d = JSON.parse(el.dataset.pistaDatos ?? '{}') as Datos
    } catch {
      /* sin datos: la ficha explica en general */
    }
    const texto = p.lee ? document.querySelector(p.lee)?.textContent?.replace(/\s+/g, ' ').trim() : ''
    return texto ? { ...d, texto } : d
  }

  function pintar(p: Pista, el: HTMLElement): HTMLElement {
    const aqui = p.aqui?.(datosDe(el, p)) ?? null
    const ficha = document.createElement('div')
    ficha.className = 'ay-ficha'
    ficha.id = 'ay-ficha'
    ficha.setAttribute('popover', 'manual')
    ficha.setAttribute('data-lenis-prevent', '')
    ficha.setAttribute('role', 'dialog')
    ficha.setAttribute('aria-labelledby', 'ay-ficha-t')
    ficha.innerHTML = `
      <div class="ay-ficha-cab"><b id="ay-ficha-t">${esc(p.titulo)}</b><button type="button" class="ay-x" data-cerrar aria-label="${T.cerrar}">${icono.cerrar}</button></div>
      <p>${esc(p.que)}</p>
      ${aqui ? `<p class="ay-ficha-aqui"><i aria-hidden="true"></i>${esc(aqui)}</p>` : ''}
      ${p.explicador ? '<div class="ay-ficha-escena"></div>' : ''}
      ${p.hacer ? `<p class="ay-ficha-hacer">${esc(p.hacer)}</p>` : ''}
      ${p.recorrido && conRecorrido.has(p.recorrido) ? `<button type="button" class="ay-btn ay-btn-suave" data-ayuda-empezar="${esc(p.recorrido)}">${T.muestrame}${icono.ir}</button>` : ''}`
    return ficha
  }

  function colocar() {
    if (!abierta) return
    const { el, ficha } = abierta
    const s = ubicarFicha(caja(el), ficha.offsetHeight, window.innerWidth, window.innerHeight)
    ficha.dataset.modo = s.modo
    ficha.dataset.lado = s.lado
    Object.assign(ficha.style, { left: `${s.left}px`, top: `${s.top}px`, width: `${s.width}px` })
    const a = caja(el)
    ficha.style.setProperty('--pico', `${Math.round(a.left + a.width / 2 - s.left)}px`)
    // La altura depende del ancho, que se acaba de fijar: se corrige una vez.
    const alto = ficha.offsetHeight
    if (Math.abs(alto - s.height) > 1) {
      ficha.style.top = `${ubicarFicha(a, alto, window.innerWidth, window.innerHeight).top}px`
    }
  }

  function abrir(el: HTMLElement, fija: boolean) {
    window.clearTimeout(espera)
    window.clearTimeout(salida)
    if (abierta?.el === el) {
      abierta.fija ||= fija
      return
    }
    const p = ayuda.pistas[el.dataset.pista ?? '']
    if (!p) return
    const vecina = !!abierta
    cerrar()
    const ficha = pintar(p, el)
    el.after(ficha)
    if ('showPopover' in ficha) ficha.showPopover()
    else (ficha as HTMLElement).classList.add('ay-sin-popover')
    const hueco = ficha.querySelector<HTMLElement>('.ay-ficha-escena')
    const escena = p.explicador && hueco ? montarEscena(hueco, p.explicador, { idioma: c.idioma }) : null
    const resaltada = p.resalta ? document.querySelector(p.resalta) : null
    resaltada?.setAttribute('data-ay-resalte', '')
    el.setAttribute('aria-expanded', 'true')
    el.setAttribute('aria-controls', 'ay-ficha')
    abierta = { el, ficha, fija, escena, resaltada, top: caja(el).top, llegando: el.matches(':focus-visible') }
    window.clearTimeout(llegada)
    if (abierta.llegando) llegada = window.setTimeout(() => abierta && (abierta.llegando = false), LLEGAR_MS)
    colocar()
    vigiaAlto.observe(ficha)
    // La hoja ocupa la parte de abajo: si el término quedó debajo, sube.
    if (ficha.dataset.modo === 'hoja') traer(el)
    if (!reducido() && !vecina) {
      const desde = ficha.dataset.modo === 'hoja' ? 'translateY(18px)' : `translateY(${ficha.dataset.lado === 'arriba' ? 5 : -5}px) scale(.97)`
      ficha.animate([{ opacity: 0, transform: desde }, { opacity: 1, transform: 'none' }], { duration: 200, easing: 'cubic-bezier(.22,1,.36,1)' })
    }
  }

  function cerrar(devolverFoco = false) {
    window.clearTimeout(espera)
    window.clearTimeout(salida)
    if (!abierta) return
    const { el, ficha, escena, resaltada } = abierta
    abierta = null
    vigiaAlto.disconnect()
    const enfocada = ficha.contains(document.activeElement)
    escena?.desmontar()
    resaltada?.removeAttribute('data-ay-resalte')
    ficha.remove()
    el.setAttribute('aria-expanded', 'false')
    el.removeAttribute('aria-controls')
    if (devolverFoco || enfocada) el.focus({ preventScroll: true })
  }

  // Con la clase: hay figuras del sitio que usan el mismo atributo para lo suyo.
  const termino = (t: EventTarget | null) => (t instanceof Element ? t.closest<HTMLElement>('.pista[data-pista]') : null)
  const enFicha = (t: EventTarget | null) => !!abierta && t instanceof Node && abierta.ficha.contains(t)

  // Se mira el movimiento y no la entrada (`pointerover`): esa también ocurre
  // cuando la página se desplaza, o cambia, debajo de un cursor quieto, y ahí
  // nadie está pidiendo una explicación.
  let raton = { x: -1, y: -1 }
  let candidato: HTMLElement | null = null
  document.addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerType !== 'mouse' || (e.clientX === raton.x && e.clientY === raton.y)) return
      raton = { x: e.clientX, y: e.clientY }
      const el = termino(e.target)
      if (el !== candidato) {
        candidato = el
        window.clearTimeout(espera)
        // Con una ya abierta, la siguiente no espera: la persona está leyendo.
        if (el && abierta?.el !== el && !abierta?.fija) espera = window.setTimeout(() => abrir(el, false), abierta ? 40 : ABRIR_MS)
      }
      if (!abierta || abierta.fija) return
      const dentro = enPaso(raton, caja(abierta.el), caja(abierta.ficha))
      window.clearTimeout(salida)
      if (!dentro) salida = window.setTimeout(() => cerrar(), CERRAR_MS)
    },
    { passive: true }
  )

  document.addEventListener('focusin', (e) => {
    const el = termino(e.target)
    if (el?.matches(':focus-visible')) abrir(el, false)
    else if (abierta && !enFicha(e.target) && e.target !== abierta.el) cerrar()
  })

  document.addEventListener('click', (e) => {
    const el = termino(e.target)
    if (el) {
      e.preventDefault()
      if (abierta?.el === el && abierta.fija) cerrar()
      else abrir(el, true)
      return
    }
    if (enFicha(e.target)) {
      // «Muéstrame cómo» lo atiende el lanzador; aquí solo se quita del medio.
      if ((e.target as Element).closest('[data-cerrar], [data-ayuda-empezar]')) window.setTimeout(() => cerrar(), 0)
      return
    }
    cerrar()
  })

  document.addEventListener(
    'keydown',
    (e) => {
      if (e.key !== 'Escape' || !abierta) return
      // Solo se cierra la ficha: la ventana que haya debajo se queda.
      e.preventDefault()
      e.stopPropagation()
      cerrar(enFicha(document.activeElement))
    },
    true
  )

  // La ficha acompaña a su término en un desplazamiento corto (la inercia de la
  // rueda sigue un momento después de llegar) y se cierra si la persona se va.
  window.addEventListener('scroll', (e) => {
    if (!abierta || (e.target instanceof Node && abierta.ficha.contains(e.target))) return
    if (window.innerWidth < ANGOSTO) return
    const { top } = caja(abierta.el)
    // Con el teclado es al revés: el navegador trae el término enfocado, a veces
    // desde muy lejos, y la distancia solo cuenta desde que llega a la pantalla.
    if (abierta.llegando) {
      abierta.top = top
      window.clearTimeout(llegada)
      llegada = window.setTimeout(() => abierta && (abierta.llegando = false), LLEGAR_MS)
    }
    if (Math.abs(top - abierta.top) > 90) cerrar()
    else colocar()
  }, { capture: true, passive: true })
  window.addEventListener('resize', colocar)
  // Un explicador puede llegar después, o cambiar de alto cuando se toca.
  const vigiaAlto = new ResizeObserver(colocar)

  // El gesto que trajo este archivo ya pasó: se repite aquí.
  const g = ultimoGesto()
  if (!g) return
  if (g.tipo === 'click') abrir(g.el, true)
  else if (g.tipo === 'focusin' ? g.el.matches(':focus-visible') : g.puntero === 'mouse' && g.el.matches(':hover')) abrir(g.el, false)
}
