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
import { cargarAyuda } from './cargar'
import { caja, esc, icono, reducido, traer } from './dom'

/** Lo justo para no abrir fichas al cruzar la página con el cursor. */
const ABRIR_MS = 130
const CERRAR_MS = 200

export type Gesto = { el: HTMLElement; tipo: string; puntero: string }
type Abierta = { el: HTMLElement; ficha: HTMLElement; fija: boolean; escena: EscenaMontada | null; resaltada: Element | null }

export async function montarPistas(c: ContextoAyuda, ultimoGesto: () => Gesto | null): Promise<void> {
  const ayuda = await cargarAyuda(c.superficie)
  const conRecorrido = c.soloPistas ? new Set<string>() : new Set(recorridosPara(ayuda.recorridos, c).map((r) => r.id))
  let abierta: Abierta | null = null
  let espera = 0
  let salida = 0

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
    ficha.setAttribute('role', 'dialog')
    ficha.setAttribute('aria-labelledby', 'ay-ficha-t')
    ficha.innerHTML = `
      <div class="ay-ficha-cab"><b id="ay-ficha-t">${esc(p.titulo)}</b><button type="button" class="ay-x" data-cerrar aria-label="Cerrar">${icono.cerrar}</button></div>
      <p>${esc(p.que)}</p>
      ${aqui ? `<p class="ay-ficha-aqui"><i aria-hidden="true"></i>${esc(aqui)}</p>` : ''}
      ${p.explicador ? '<div class="ay-ficha-escena"></div>' : ''}
      ${p.hacer ? `<p class="ay-ficha-hacer">${esc(p.hacer)}</p>` : ''}
      ${p.recorrido && conRecorrido.has(p.recorrido) ? `<button type="button" class="ay-btn ay-btn-suave" data-ayuda-empezar="${esc(p.recorrido)}">Muéstrame cómo${icono.ir}</button>` : ''}`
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
    const escena = p.explicador && hueco ? montarEscena(hueco, p.explicador) : null
    const resaltada = p.resalta ? document.querySelector(p.resalta) : null
    resaltada?.setAttribute('data-ay-resalte', '')
    el.setAttribute('aria-expanded', 'true')
    el.setAttribute('aria-controls', 'ay-ficha')
    abierta = { el, ficha, fija, escena, resaltada }
    colocar()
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
    const enfocada = ficha.contains(document.activeElement)
    escena?.desmontar()
    resaltada?.removeAttribute('data-ay-resalte')
    ficha.remove()
    el.setAttribute('aria-expanded', 'false')
    el.removeAttribute('aria-controls')
    if (devolverFoco || enfocada) el.focus({ preventScroll: true })
  }

  const termino = (t: EventTarget | null) => (t instanceof Element ? t.closest<HTMLElement>('[data-pista]') : null)
  const enFicha = (t: EventTarget | null) => !!abierta && t instanceof Node && abierta.ficha.contains(t)

  document.addEventListener('pointerover', (e) => {
    // En pantalla táctil el dedo "pasa por encima" justo antes de tocar.
    if (e.pointerType !== 'mouse') return
    const el = termino(e.target)
    if (el) {
      window.clearTimeout(espera)
      if (abierta?.el === el) return window.clearTimeout(salida)
      if (abierta?.fija) return
      // Con una ya abierta, la siguiente no espera: la persona está leyendo.
      espera = window.setTimeout(() => abrir(el, false), abierta ? 40 : ABRIR_MS)
    } else if (enFicha(e.target)) {
      window.clearTimeout(salida)
      window.clearTimeout(espera)
    }
  })

  document.addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerType !== 'mouse') return
      if (!termino(e.target)) window.clearTimeout(espera)
      if (!abierta || abierta.fija) return
      const dentro = enPaso({ x: e.clientX, y: e.clientY }, caja(abierta.el), caja(abierta.ficha))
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

  // Al desplazar la página, la ficha seguiría flotando lejos de su término.
  window.addEventListener('scroll', (e) => {
    if (abierta && !(e.target instanceof Node && abierta.ficha.contains(e.target))) {
      if (window.innerWidth < ANGOSTO) return
      cerrar()
    }
  }, { capture: true, passive: true })
  window.addEventListener('resize', colocar)

  // El gesto que trajo este archivo ya pasó: se repite aquí.
  const g = ultimoGesto()
  if (!g) return
  if (g.tipo === 'click') abrir(g.el, true)
  else if (g.tipo === 'focusin' ? g.el.matches(':focus-visible') : g.puntero === 'mouse' && g.el.matches(':hover')) abrir(g.el, false)
}
