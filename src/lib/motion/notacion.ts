// Leyenda viva de los diagramas de `/docs`: al señalar un símbolo sale qué
// significa y se encienden los iguales; al señalar una entrada de la leyenda, se
// encienden los suyos.
//
//   <g data-n="punta mensaje">            lo que un símbolo es; cuenta la última
//   <li data-notacion="mensaje">          su entrada en la leyenda
//   <h3 data-notacion-dice>               qué parte se muestra, si no es toda
//
// El texto sale de la propia leyenda, que ya está en la página para quien no usa
// ratón: así no hay dos explicaciones que puedan separarse.
//
// Solo navegador. Fail-open: si algo falla, los diagramas quedan como estaban.

const SEP = 14
/** Quien solo lee deja el cursor quieto encima: que no le salte nada al cruzar. */
const ESPERA = 180

export function montarNotacion(raiz: ParentNode = document) {
  const leyenda = new Map([...raiz.querySelectorAll<HTMLElement>('[data-notacion]')].map((e) => [e.dataset.notacion!, e]))
  const simbolos = [...raiz.querySelectorAll<SVGElement | HTMLElement>('[data-n]')]
  if (!leyenda.size || !simbolos.length) return

  const ficha = document.createElement('div')
  ficha.className = 'notacion-ficha'
  ficha.setAttribute('popover', 'manual')
  // Decorativa para el lector de pantalla: la leyenda ya le dijo lo mismo.
  ficha.setAttribute('aria-hidden', 'true')
  document.body.append(ficha)

  const claves = (el: Element) => (el.getAttribute('data-n') ?? '').split(' ')
  let activa: string | null = null

  function encender(clave: string | null) {
    if (clave === activa) return
    activa = clave
    const si = clave ? simbolos.filter((s) => claves(s).includes(clave)) : []
    // Un símbolo dentro de otro (un artefacto en su nodo) no se puede apagar por
    // fuera: la opacidad del de afuera lo arrastraría.
    for (const s of simbolos) {
      const cerca = si.some((x) => x === s || x.contains(s) || s.contains(x))
      s.classList.toggle('notacion-no', si.length > 0 && !cerca)
    }
    leyenda.forEach((li, k) => li.classList.toggle('notacion-si', k === clave))
  }

  function mostrar(clave: string, x: number, y: number) {
    const li = leyenda.get(clave)
    if (!li) return ocultar()
    if (ficha.dataset.clave !== clave) {
      ficha.dataset.clave = clave
      const partes = li.querySelectorAll('[data-notacion-dice]')
      ficha.replaceChildren(...(partes.length ? [...partes] : [...li.childNodes]).map((n) => n.cloneNode(true)))
    }
    if (!ficha.matches(':popover-open')) ficha.showPopover()
    const { width: w, height: h } = ficha.getBoundingClientRect()
    const izq = Math.max(10, Math.min(innerWidth - w - 10, x - w / 2))
    const top = y + SEP + 6 + h > innerHeight ? y - h - SEP : y + SEP + 6
    ficha.style.transform = `translate(${Math.round(izq)}px, ${Math.round(Math.max(10, top))}px)`
    encender(clave)
  }

  let turno: ReturnType<typeof setTimeout> | undefined
  function ocultar() {
    clearTimeout(turno)
    if (ficha.matches(':popover-open')) ficha.hidePopover()
    encender(null)
  }

  // El último de la lista que tenga entrada: un mensaje es también su punta.
  const claveDe = (t: EventTarget | null) => {
    const s = t instanceof Element ? t.closest('[data-n]') : null
    return s ? (claves(s).filter((k) => leyenda.has(k)).at(-1) ?? null) : null
  }

  // Un solo oyente por página: hay diagramas con más de cien símbolos.
  document.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return
    const clave = claveDe(e.target)
    clearTimeout(turno)
    if (clave) {
      if (ficha.matches(':popover-open')) mostrar(clave, e.clientX, e.clientY)
      else turno = setTimeout(() => mostrar(clave, e.clientX, e.clientY), ESPERA)
      return
    }
    const li = e.target instanceof Element ? e.target.closest<HTMLElement>('[data-notacion]') : null
    if (ficha.matches(':popover-open')) ficha.hidePopover()
    encender(li?.dataset.notacion ?? null)
  }, { passive: true })
  document.addEventListener('click', (e) => {
    const clave = claveDe(e.target)
    if (clave) mostrar(clave, e.clientX, e.clientY)
    else ocultar()
  })
  document.addEventListener('keydown', (e) => e.key === 'Escape' && ocultar())
  addEventListener('scroll', ocultar, { passive: true, capture: true })
}
