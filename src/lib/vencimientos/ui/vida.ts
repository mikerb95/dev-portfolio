// La vida de un dominio, etapa por etapa. Corre sola una vez al llegar a ella y
// después obedece a quien la mira. Solo navegador.
import { fechaDeDia } from '../textos'
import { faseDe, FASES, type FaseId } from '../vida-dominio'
import { alVerse, pausarSiNoSeVe, reducido } from './dom'

export function montarVida(raiz: HTMLElement): void {
  const hoy = Number(raiz.dataset.hoy)
  const barra = raiz.querySelector<HTMLElement>('.vd-barra')!
  const botones = [...raiz.querySelectorAll<HTMLButtonElement>('[data-ir]')]
  const viajero = raiz.querySelector<HTMLElement>('[data-viajero]')!
  const marcaHoy = raiz.querySelector<HTMLElement>('[data-hoy-marca]')!
  const chips = [...raiz.querySelectorAll<HTMLButtonElement>('[data-dominio]')]
  const texto = raiz.querySelector<HTMLElement>('[data-vd-texto]')!
  let vence = Number(chips[0]?.dataset.vence)
  let real: FaseId = faseDe(vence - hoy)
  let relojes: number[] = []
  let vuelta = 0

  /** Centro de una etapa, en píxeles desde el borde de la barra. */
  const centro = (id: FaseId) => { const b = botones.find((x) => x.dataset.ir === id)!; return b.offsetLeft + b.offsetWidth / 2 }
  /** Dónde cae hoy dentro de su etapa. La activa no tiene principio: se usa el último año. */
  function lugarDeHoy(): number {
    const b = botones.find((x) => x.dataset.ir === real)!
    const f = FASES.find((x) => x.id === real)!
    const pasados = hoy - vence
    const [a, z] = [Number.isFinite(f.desde) ? f.desde : -365, Number.isFinite(f.hasta) ? f.hasta : f.desde + 60]
    return b.offsetLeft + b.offsetWidth * Math.min(0.97, Math.max(0.03, (pasados - a) / (z - a)))
  }

  function ir(id: FaseId) {
    raiz.dataset.fase = id
    raiz.toggleAttribute('data-en-casa', id === real)
    // Solo se anuncia lo que alguien pidió, no la vuelta que da sola.
    texto.setAttribute('aria-live', raiz.hasAttribute('data-corriendo') ? 'off' : 'polite')
    for (const b of botones) b.setAttribute('aria-pressed', String(b.dataset.ir === id))
    for (const p of raiz.querySelectorAll<HTMLElement>('[data-parrafo]')) p.hidden = p.dataset.parrafo !== id
    const x = id === real ? lugarDeHoy() : centro(id)
    const medio = viajero.offsetWidth / 2
    // El nombre nunca se sale de la barra; su punta sí sigue en el sitio exacto.
    const c = Math.max(medio, Math.min(barra.offsetWidth - medio, x))
    viajero.style.setProperty('--vx', `${c}px`)
    viajero.style.setProperty('--punta', `${x - c}px`)
    // Donde el nombre le caería encima, la palabra "hoy" se quita y queda la línea.
    raiz.toggleAttribute('data-tapa-hoy', Math.abs(lugarDeHoy() - c) < medio + 14)
  }

  function parar() {
    relojes.forEach((r) => window.clearTimeout(r))
    relojes = []
    window.clearTimeout(vuelta)
    raiz.removeAttribute('data-corriendo')
  }

  function correr() {
    parar()
    raiz.setAttribute('data-corriendo', '')
    FASES.forEach((f, i) => relojes.push(window.setTimeout(() => ir(f.id), i * 1700)))
    relojes.push(window.setTimeout(() => { raiz.removeAttribute('data-corriendo'); ir(real) }, FASES.length * 1700 + 700))
  }

  function elegir(b: HTMLButtonElement) {
    parar()
    vence = Number(b.dataset.vence)
    real = faseDe(vence - hoy)
    for (const c of chips) c.setAttribute('aria-pressed', String(c === b))
    for (const n of raiz.querySelectorAll('[data-viajero-nombre], [data-ventana-nombre]')) n.textContent = b.dataset.dominio ?? ''
    for (const c of raiz.querySelectorAll<HTMLElement>('[data-corte]')) cambiar(c, fechaDeDia(vence + Number(c.dataset.corte), hoy))
    for (const r of raiz.querySelectorAll<HTMLElement>('[data-rango]')) {
      const i = Number(r.dataset.rango)
      const f = FASES[i]!
      const [d, h] = [fechaDeDia(vence + f.desde, hoy), fechaDeDia(vence + f.hasta, hoy)]
      r.textContent = i === 0 ? `hasta el ${h}` : i === FASES.length - 1 ? `desde el ${d}` : `del ${d} al ${h}`
    }
    marcaHoy.style.setProperty('--hx', `${lugarDeHoy()}px`)
    ir(real)
  }

  function cambiar(el: HTMLElement, texto: string) {
    if (el.textContent === texto) return
    el.textContent = texto
    if (!reducido()) el.animate([{ opacity: 0, translate: '0 6px' }, { opacity: 1, translate: '0 0' }], { duration: 300, easing: 'cubic-bezier(.22,1,.36,1)' })
  }

  for (const b of botones) {
    const id = b.dataset.ir as FaseId
    b.addEventListener('click', () => { parar(); ir(id) })
    b.addEventListener('focus', () => { if (b.matches(':focus-visible')) { parar(); ir(id) } })
    b.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { parar(); ir(id) } })
  }
  // Al salir de la barra vuelve a donde está de verdad, con un respiro para leer.
  barra.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') vuelta = window.setTimeout(() => ir(real), 3200) })
  for (const c of chips) c.addEventListener('click', () => elegir(c))
  raiz.querySelector('[data-repetir]')?.addEventListener('click', () => (reducido() ? ir(real) : correr()))

  pausarSiNoSeVe(raiz)
  const colocar = () => { marcaHoy.style.setProperty('--hx', `${lugarDeHoy()}px`); if (!relojes.length) ir(real) }
  colocar()
  raiz.setAttribute('data-viva', '')
  new ResizeObserver(colocar).observe(barra)
  if (!reducido()) alVerse(raiz, () => { relojes.push(window.setTimeout(correr, 500)) }, 0.55)
}
