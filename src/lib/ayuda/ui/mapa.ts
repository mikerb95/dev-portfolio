// «¿Qué es cada cosa?»: la pantalla se oscurece y cada parte queda recortada con
// su nombre. Se recorre con el cursor, con las flechas o con los botones.
//
// Es un `<dialog>` modal transparente: lo de atrás se ve pero no se toca, y el
// foco se queda adentro sin escribir nada para eso.
//
// Solo navegador.

import type { ContextoAyuda, Zona } from '../../../data/ayuda/tipos'
import { etiquetasMapa, type Caja } from '../geometria'
import { zonasDe } from '../logica'
import { textosAyuda } from '../textos'
import { cargarAyuda } from './cargar'
import { cabecera, caja, enCabecera, esc, icono, reducido, rutaAqui, traer, visible } from './dom'

type Puesta = Zona & { el: HTMLElement; c: Caja }

export async function abrirMapa(c: ContextoAyuda, origen: HTMLElement | null): Promise<void> {
  const { zonas } = await cargarAyuda(c)
  const T = textosAyuda(c.idioma)
  const presentes = zonasDe(zonas, rutaAqui(), c.rol).flatMap((z) => {
    const el = visible(z.selector)
    return el ? [{ ...z, el }] : []
  })
  if (!presentes.length || document.querySelector('.ay-mapa')) return

  const d = document.createElement('dialog')
  d.className = 'ay-mapa'
  d.setAttribute('aria-label', T.mapa)
  d.innerHTML = `
    <svg class="ay-mapa-velo" aria-hidden="true"><path fill-rule="evenodd"/></svg>
    <div class="ay-mapa-zonas">${presentes.map((z, i) => `<button type="button" class="ay-zona" data-i="${i}" style="--i:${i}" aria-label="${esc(z.titulo)}: ${esc(z.texto)}"></button><span class="ay-zona-nombre" data-n="${i}" style="--i:${i}" aria-hidden="true">${esc(z.titulo)}</span>`).join('')}</div>
    <section class="ay-mapa-panel">
      <div class="ay-mapa-texto" aria-live="polite"><b></b><p></p></div>
      <div class="ay-mapa-mandos">
        <button type="button" class="ay-btn ay-btn-suave" data-mover="-1">${T.anterior}</button>
        <button type="button" class="ay-btn ay-btn-fuerte" data-mover="1">${T.siguiente}</button>
      </div>
      <button type="button" class="ay-x" data-cerrar aria-label="${T.cerrarMapa}">${icono.cerrar}</button>
    </section>`
  document.body.append(d)

  const velo = d.querySelector('path')!
  const botones = [...d.querySelectorAll<HTMLElement>('.ay-zona')]
  const nombres = [...d.querySelectorAll<HTMLElement>('.ay-zona-nombre')]
  const panel = d.querySelector<HTMLElement>('.ay-mapa-panel')!
  let actual = -1
  let pedido = 0

  function colocar() {
    pedido = 0
    const vw = document.documentElement.clientWidth
    const vh = window.innerHeight
    const techo = cabecera() + 4
    const puestas: Puesta[] = presentes.map((z) => {
      const c = caja(z.el, 5)
      if (enCabecera(z.el)) return { ...z, c }
      // Lo que ya se metió debajo de la cabecera fija no se ve: se recorta ahí.
      const top = Math.max(c.top, techo)
      return { ...z, c: { ...c, top, height: Math.max(0, c.top + c.height - top) } }
    })
    const lugares = etiquetasMapa(puestas.map((p) => p.c), nombres.map((n) => n.offsetWidth), vw, vh)
    let hueco = `M0 0H${vw}V${vh}H0Z`
    puestas.forEach(({ c: z }, i) => {
      const seVe = z.height > 16 && z.top < vh
      botones[i].style.visibility = seVe ? '' : 'hidden'
      nombres[i].toggleAttribute('data-sin-sitio', !seVe || !lugares[i])
      if (!seVe) return
      const r = Math.min(14, z.height / 2, z.width / 2)
      hueco += `M${z.left + r} ${z.top}h${z.width - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${z.height - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${2 * r - z.width}a${r} ${r} 0 0 1 ${-r} ${-r}v${2 * r - z.height}a${r} ${r} 0 0 1 ${r} ${-r}z`
      Object.assign(botones[i].style, { left: `${z.left}px`, top: `${z.top}px`, width: `${z.width}px`, height: `${z.height}px`, borderRadius: `${r}px` })
      const l = lugares[i]
      if (l) Object.assign(nombres[i].style, { left: `${l.left}px`, top: `${l.top}px` })
    })
    velo.setAttribute('d', hueco)
    // El panel no puede tapar la zona que está explicando.
    const z = puestas[actual]?.c
    if (z) panel.dataset.lado = z.top + z.height / 2 > vh * 0.62 && z.top > panel.offsetHeight + 30 ? 'arriba' : 'abajo'
  }
  const pedir = () => {
    if (!pedido) pedido = requestAnimationFrame(colocar)
  }

  function elegir(i: number, llevar: boolean) {
    const n = (i + presentes.length) % presentes.length
    if (n === actual) return
    actual = n
    const z = presentes[n]
    botones.forEach((b, k) => b.toggleAttribute('data-actual', k === n))
    nombres.forEach((b, k) => b.toggleAttribute('data-actual', k === n))
    const texto = panel.querySelector<HTMLElement>('.ay-mapa-texto')!
    texto.querySelector('b')!.textContent = z.titulo
    texto.querySelector('p')!.textContent = z.texto
    if (!reducido()) texto.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 220, easing: 'ease-out' })
    if (llevar) traer(z.el)
    pedir()
  }

  const ctl = new AbortController()
  const op = { signal: ctl.signal }
  d.addEventListener('pointerover', (e) => {
    const b = (e.target as Element).closest<HTMLElement>('.ay-zona')
    if (b && e.pointerType === 'mouse') elegir(Number(b.dataset.i), false)
  }, op)
  d.addEventListener('focusin', (e) => {
    const b = (e.target as Element).closest<HTMLElement>('.ay-zona')
    if (b) elegir(Number(b.dataset.i), true)
  }, op)
  d.addEventListener('click', (e) => {
    const t = e.target as Element
    const zona = t.closest<HTMLElement>('.ay-zona')
    const mover = t.closest<HTMLElement>('[data-mover]')
    if (zona) elegir(Number(zona.dataset.i), true)
    else if (mover) elegir(actual + Number(mover.dataset.mover), true)
    // Tocar lo oscuro es salir, como en cualquier ventana.
    else if (t.closest('[data-cerrar]') || !t.closest('.ay-mapa-panel')) d.close()
  }, op)
  d.addEventListener('keydown', (e) => {
    const paso = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]
    if (!paso) return
    e.preventDefault()
    elegir(actual + paso, true)
  }, op)
  window.addEventListener('scroll', pedir, { ...op, capture: true, passive: true })
  window.addEventListener('resize', pedir, op)
  d.addEventListener('close', () => {
    ctl.abort()
    d.remove()
    origen?.focus({ preventScroll: true })
  })

  d.showModal()
  colocar()
  elegir(0, false)
  panel.querySelector<HTMLElement>('[data-mover="1"]')?.focus({ preventScroll: true })
}
