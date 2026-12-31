// El recorrido en pantalla: un globo que acompaña a la persona, ilumina lo que
// toca usar y avanza cuando ella lo hace. No bloquea la página ni escribe nada:
// los botones que se tocan son los de siempre.
//
// Solo navegador. Las decisiones (qué paso toca, qué falta) están en logica.ts.

import type { ContextoAyuda, Paso, Recorrido } from '../../../data/ayuda/tipos'
import { montarEscena, type EscenaMontada } from '../../motion/ayuda/escenas'
import { empezar, irAPaso, pausar, terminar } from '../estado'
import { ANGOSTO, conector, ubicarGlobo, type Caja } from '../geometria'
import {
  casaRuta,
  enLugar,
  CITA_BOTON,
  etiquetaBoton,
  pasoInicial,
  queFalta,
  recorridosPara,
  resolverPaso,
  sugerido,
  type Lugar,
} from '../logica'
import { almacen, type Almacen } from './almacen'
import { cargarAyuda } from './cargar'
import { alCambiarDialogo, caja, dialogoAbierto, encima, esc, icono, ocultar, reducido, traer, visible } from './dom'

/** Marca que se llegó a esta página con «Llévame»: falta abrir el panel del paso. */
const LLEVAR = 'cbm-ayuda-llevar'

const lugar = (): Lugar => ({
  pagina: location.pathname.replace(/\/+$/, '') || '/',
  panel: dialogoAbierto()?.id || null,
})

type Motor = { iniciar: (id: string) => void; pausarActivo: () => void }

let motor: Promise<Motor> | null = null

/** Un solo motor por página, creado la primera vez que hace falta. */
export function motorRecorridos(c: ContextoAyuda): Promise<Motor> {
  motor ??= cargarAyuda(c.superficie).then((a) => crear(almacen(c), recorridosPara(a.recorridos, c)))
  return motor
}

function crear(alm: Almacen, recorridos: Recorrido[]): Motor {
  const capa = document.createElement('div')
  capa.className = 'ay-capa'
  capa.setAttribute('popover', 'manual')
  capa.innerHTML = `
    <div class="ay-foco" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
    <svg class="ay-trazo" aria-hidden="true"><path class="ay-trazo-base"/><path class="ay-trazo-luz" pathLength="1"/><circle class="ay-trazo-onda" r="4"/><circle class="ay-trazo-punta" r="4"/></svg>
    <span class="ay-mano" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 3l14 8-6 1.6L10 19z"/></svg></span>
    <section class="ay-globo" role="dialog" aria-modal="false" aria-labelledby="ay-paso" aria-describedby="ay-texto">
      <div class="ay-globo-cab"><span class="ay-globo-nombre"></span><button type="button" class="ay-x" data-salir aria-label="Salir del recorrido">${icono.cerrar}</button></div>
      <div class="ay-tramos" aria-hidden="true"></div>
      <div class="ay-cuerpo"></div>
      <div class="ay-globo-pie">
        <button type="button" class="ay-btn ay-btn-suave" data-atras>Atrás</button>
        <span class="ay-cuenta"></span>
        <button type="button" class="ay-btn ay-btn-fuerte" data-sig>Siguiente</button>
      </div>
      <div class="ay-solo-voz" role="status" aria-live="polite"></div>
    </section>`

  const q = <T extends Element>(s: string) => capa.querySelector(s) as T
  const foco = q<HTMLElement>('.ay-foco')
  const trazo = q<SVGSVGElement>('.ay-trazo')
  const mano = q<HTMLElement>('.ay-mano')
  const globo = q<HTMLElement>('.ay-globo')
  const cuerpo = q<HTMLElement>('.ay-cuerpo')
  const btnSig = q<HTMLButtonElement>('[data-sig]')
  const btnAtras = q<HTMLButtonElement>('[data-atras]')

  type Montado = {
    r: Recorrido
    i: number
    paso: Paso
    /** Lo que se dice de "todavía no estás ahí"; para no repintar igual. */
    falta: string
    objetivo: HTMLElement | null
    traido: boolean
    desde: number
    fin: boolean
    escena: EscenaMontada | null
  }
  let m: Montado | null = null
  let pedido = 0
  let geo = ''
  let viajeHasta = 0
  let vigia: (() => void)[] = []

  const activo = () => {
    const a = alm.leer().activa
    const r = a && recorridos.find((x) => x.id === a.id)
    return a && r ? { a, r } : null
  }

  /** Pasos que en esta pantalla sí tienen algo que mostrar: los demás no cuentan. */
  const aplica = (p: Paso) => {
    const l = lugar()
    return !(p.opcional && !p.panel && casaRuta(p.pagina, l.pagina) && !visible(p.objetivo))
  }

  // ── Pintar un paso ──────────────────────────────────────────────────────

  function pintarPaso(r: Recorrido, i: number) {
    const antes = m
    antes?.escena?.desmontar()
    const paso = r.pasos[i]
    const cuentan = r.pasos.filter((p, k) => k === i || aplica(p))
    const pos = cuentan.indexOf(paso)
    const ultimo = pos === cuentan.length - 1

    q<HTMLElement>('.ay-globo-nombre').textContent = r.titulo
    q<HTMLElement>('.ay-tramos').innerHTML = cuentan
      .map((_, k) => `<span class="${k < pos ? 'hecho' : k === pos ? 'actual' : ''}"></span>`)
      .join('')
    q<HTMLElement>('.ay-cuenta').textContent = `${pos + 1} de ${cuentan.length}`
    cuerpo.innerHTML = `
      <div class="ay-escena"></div>
      <div class="ay-dicho"><h2 id="ay-paso" class="ay-paso">${esc(paso.titulo)}</h2>
        <p id="ay-texto" class="ay-texto">${marcarBoton(paso.texto)}</p>
        <div class="ay-falta" hidden></div></div>`
    btnAtras.disabled = pos === 0
    btnSig.textContent = ultimo ? 'Terminar' : 'Siguiente'
    btnSig.dataset.fin = ultimo ? 'si' : ''

    // La sesión de lectura no debería perderse el cambio: el foco sigue donde
    // la persona lo tenga (quizá en un campo), así que el paso se anuncia.
    q<HTMLElement>('.ay-solo-voz').textContent = `Paso ${pos + 1} de ${cuentan.length}. ${paso.titulo}. ${paso.texto}`

    m = { r, i, paso, falta: '', objetivo: null, traido: false, desde: performance.now(), fin: false, escena: null }
    const alto = window.innerHeight
    // En un celular bajo la escena empujaría el texto fuera de la hoja.
    if (window.innerWidth >= 640 || alto >= 680) {
      m.escena = montarEscena(cuerpo.querySelector<HTMLElement>('.ay-escena')!, paso.escena, {
        etiqueta: etiquetaBoton(paso.texto),
        ejemplo: paso.ejemplo,
      })
    } else {
      cuerpo.querySelector('.ay-escena')!.remove()
    }

    capa.dataset.velo = 'fuerte'
    geo = ''
    viajeHasta = antes && !reducido() ? performance.now() + 520 : 0
    if (!reducido()) {
      const dir = alm.leer().activa?.dir ?? 1
      cuerpo.animate(
        [
          { opacity: 0, transform: `translateX(${antes ? dir * 14 : 0}px)` },
          { opacity: 1, transform: 'none' },
        ],
        { duration: 320, easing: 'cubic-bezier(.22,1,.36,1)' }
      )
      if (!antes) {
        globo.animate(
          [
            { opacity: 0, scale: 0.94 },
            { opacity: 1, scale: 1 },
          ],
          { duration: 380, easing: 'cubic-bezier(.22,1,.36,1)' }
        )
      }
    }
  }

  /** El botón que se pide tocar se lee como botón, no como una cita. */
  const marcarBoton = (t: string) => esc(t).replace(CITA_BOTON, '$1<b class="ay-tecla">$2</b>')

  function decirFalta(clave: string, html: string) {
    if (!m || m.falta === clave) return
    m.falta = clave
    const caja = cuerpo.querySelector<HTMLElement>('.ay-falta')
    if (!caja) return
    caja.innerHTML = html
    caja.hidden = !html
    geo = ''
  }

  // ── Bucle: qué toca ahora mismo ─────────────────────────────────────────

  const pedir = () => {
    if (!pedido) pedido = requestAnimationFrame(actualizar)
  }

  function actualizar() {
    pedido = 0
    const act = activo()
    if (!act) return desmontar()
    const { a, r } = act
    const l = lugar()
    let i = resolverPaso(r, Math.min(a.paso, r.pasos.length - 1), l)

    // Lo que en esta pantalla no existe se salta sin decir nada: la página la
    // pintó el servidor completa, así que si no está es que no aplica.
    while (r.pasos[i] && !aplica(r.pasos[i])) {
      const sig = i + a.dir
      if (sig < 0) break
      if (sig >= r.pasos.length) return acabar()
      i = sig
    }
    if (i !== a.paso) alm.guardar(irAPaso(alm.leer(), i, a.dir, Date.now()))

    if (encima(capa)) geo = ''
    if (!m || m.r !== r || m.i !== i) pintarPaso(r, i)
    const paso = m!.paso
    const falta = queFalta(paso, l)

    let objetivo: HTMLElement | null = null
    if (falta) {
      const boton = visible(paso.abrir)
      if (falta.que === 'pagina') {
        decirFalta('pagina', `<span>Este paso es en otra página.</span>${llevame()}`)
      } else if (falta.que === 'cerrar') {
        decirFalta('cerrar', `<span>Hay una ventana abierta encima.</span>${llevame('Cerrarla y seguir')}`)
      } else if (boton) {
        objetivo = boton
        decirFalta(falta.que, `<span>Para seguir, toca el botón iluminado.</span>${llevame()}`)
      } else {
        decirFalta('sin-boton', `<span>${esc(paso.comoLlegar ?? 'Este paso es en una ventana que todavía no está abierta.')}</span>`)
      }
      m!.objetivo = objetivo
      m!.fin = false
    } else {
      objetivo = visible(paso.objetivo)
      if (!objetivo && paso.objetivo) {
        // Un instante de gracia: puede estar terminando de abrirse una ventana.
        if (performance.now() - m!.desde > 500) {
          m!.fin = !!paso.siNoHay
          decirFalta('no-esta', `<span>${esc(paso.siNoHay ?? 'No encuentro esto en la pantalla. Prueba recargando la página.')}</span>`)
        } else {
          window.setTimeout(pedir, 520)
        }
      } else {
        decirFalta('', '')
      }
      m!.objetivo = objetivo
    }
    btnSig.textContent = m!.fin ? 'Entendido' : btnSig.dataset.fin ? 'Terminar' : 'Siguiente'
    // Con un «Llévame» a la vista, ese es el botón: dos rellenos competirían y el
    // de siempre invita a pasar de largo un paso que no se ha visto.
    const hayLlevame = !!cuerpo.querySelector('.ay-falta:not([hidden]) [data-llevar]')
    btnSig.classList.toggle('ay-btn-fuerte', !hayLlevame)
    btnSig.classList.toggle('ay-btn-suave', hayLlevame)

    if (objetivo && !m!.traido) {
      m!.traido = true
      traer(objetivo)
    }
    colocar(objetivo)
    if (performance.now() < viajeHasta) pedir()
  }

  const llevame = (t = 'Llévame') => `<button type="button" class="ay-btn ay-btn-llevar" data-llevar>${t}${icono.ir}</button>`

  // ── Colocar foco, trazo y globo ─────────────────────────────────────────

  function colocar(objetivo: HTMLElement | null) {
    const vw = window.innerWidth
    const vh = window.innerHeight
    let c: Caja | null = null
    if (objetivo) {
      const x = caja(objetivo, 7)
      // Algo más alto que la pantalla se recorta a ella: un marco cuyo borde no
      // se ve no señala nada.
      const top = Math.max(6, x.top)
      const left = Math.max(6, x.left)
      c = {
        top,
        left,
        width: Math.min(vw - 6, x.left + x.width) - left,
        height: Math.min(vh - 6, x.top + x.height) - top,
      }
      if (c.height < 8 || c.width < 8) c = null
    }
    // La forma normal es una columna. Si así taparía lo que señala, se acuesta:
    // la escena a un lado y el texto al otro ocupan la mitad de alto.
    const medir = (forma: 'alto' | 'ancho', ancho: number) => {
      globo.dataset.forma = forma
      if (vw >= ANGOSTO) globo.style.width = `${ancho}px`
      return ubicarGlobo(c, globo.offsetHeight, vw, vh, ancho, ventana)
    }
    const v = objetivo?.closest('dialog')
    const ventana = v ? caja(v.firstElementChild ?? v) : null
    let g = medir('alto', 364)
    if (g.lado === 'suelto' && c && vw >= 760) {
      const acostado = medir('ancho', 620)
      g = acostado.lado === 'suelto' ? medir('alto', 364) : acostado
    }
    const alto = g.height
    capa.classList.toggle('viaja', performance.now() < viajeHasta)
    const nueva = [c?.left, c?.top, c?.width, c?.height, g.left, g.top, g.width, alto, vw, vh].map((v) => Math.round(v ?? -1)).join()
    if (nueva === geo) return
    geo = nueva

    globo.dataset.modo = g.modo
    globo.style.width = `${g.width}px`
    globo.style.transform = `translate(${Math.round(g.left)}px, ${Math.round(g.top)}px)`

    foco.hidden = !c
    if (c) {
      Object.assign(foco.style, { left: `${c.left}px`, top: `${c.top}px`, width: `${c.width}px`, height: `${c.height}px` })
    }

    // En la hoja del celular el trazo cruzaría media pantalla: ahí basta el foco.
    const t = c && g.modo === 'flota' ? conector(c, g) : null
    trazo.toggleAttribute('hidden', !t)
    if (t) {
      trazo.setAttribute('viewBox', `0 0 ${vw} ${vh}`)
      trazo.querySelectorAll('path').forEach((p) => p.setAttribute('d', t.d))
      trazo.querySelectorAll('circle').forEach((p) => {
        p.setAttribute('cx', String(t.bx))
        p.setAttribute('cy', String(t.by))
      })
    }

    // El cursor de muestra solo aparece si de verdad hay que tocar algo.
    const toca = c && g.modo === 'flota' && objetivo!.matches('button, a') && !!etiquetaBoton(m!.paso.texto)
    mano.hidden = !toca
    if (toca && c) {
      mano.style.setProperty('--de-x', `${t?.ax ?? g.left + g.width / 2}px`)
      mano.style.setProperty('--de-y', `${t?.ay ?? g.top}px`)
      mano.style.setProperty('--a-x', `${c.left + c.width * 0.62}px`)
      mano.style.setProperty('--a-y', `${c.top + c.height * 0.58}px`)
    }
  }

  // ── Moverse ─────────────────────────────────────────────────────────────

  function llevar(paso: Paso, intentos = 4) {
    const falta = queFalta(paso, lugar())
    if (!falta || intentos <= 0) return pedir()
    if (falta.que === 'pagina') {
      marcarLlegada()
      location.href = falta.href
      return
    }
    if (falta.que === 'cerrar') dialogoAbierto()?.close()
    else {
      const b = visible(paso.abrir)
      if (!b) return pedir()
      if (falta.que === 'entrar') marcarLlegada()
      b.click()
    }
    window.setTimeout(() => llevar(paso, intentos - 1), 90)
  }

  const marcarLlegada = () => {
    try {
      sessionStorage.setItem(LLEVAR, '1')
    } catch {
      /* se llega igual, solo que sin abrir el panel solo */
    }
  }

  function mover(dir: 1 | -1) {
    const act = activo()
    if (!act || !m) return
    if (m.fin) return salir()
    if (dir === 1 && btnSig.dataset.fin) return acabar()
    let i = m.i + dir
    while (act.r.pasos[i] && !aplica(act.r.pasos[i])) i += dir
    if (!act.r.pasos[i]) return dir === 1 ? acabar() : undefined
    alm.guardar(irAPaso(alm.leer(), i, dir, Date.now()))
    pedir()
  }

  function salir() {
    alm.guardar(pausar(alm.leer()))
    desmontar()
  }

  function acabar(navega = false) {
    const act = activo()
    alm.guardar(terminar(alm.leer(), navega))
    desmontar()
    if (act && !navega) felicitar(act.r)
  }

  function desmontar() {
    m?.escena?.desmontar()
    m = null
    geo = ''
    vigia.forEach((fn) => fn())
    vigia = []
    ocultar(capa)
  }

  function vigilar() {
    if (vigia.length) return
    const oir = (en: Window | Document, ev: string, fn: EventListener, op: AddEventListenerOptions = {}) => {
      en.addEventListener(ev, fn, op)
      vigia.push(() => en.removeEventListener(ev, fn, op))
    }
    // `capture` en scroll: también cuenta el de un contenedor interno.
    oir(window, 'scroll', pedir, { capture: true, passive: true })
    oir(window, 'resize', pedir)
    oir(document, 'portal:live', pedir)
    oir(document, 'click', (() => window.setTimeout(pedir, 0)) as EventListener)
    const ro = new ResizeObserver(pedir)
    ro.observe(document.body)
    ro.observe(globo)
    // Al abrirse una ventana la guía entra en ella ya mismo, sin esperar al
    // siguiente fotograma: mientras está afuera es inerte y no recibe ni el foco.
    const alAbrirse = () => {
      if (encima(capa)) geo = ''
      pedir()
    }
    vigia.push(() => ro.disconnect(), alCambiarDialogo(alAbrirse))

    // Lo que la persona hace en la página, sin interferir con ello.
    oir(document, 'click', alActuar('clic'), { capture: true })
    oir(document, 'change', alActuar('lleno'), { capture: true })
    oir(document, 'submit', alActuar('envio'), { capture: true })

    // En cuanto la persona usa la página, el velo se retira: ya encontró lo que
    // se le señalaba y ahora necesita ver bien lo demás.
    const suavizar = (e: Event) => {
      if (!(e.target instanceof Node && capa.contains(e.target))) capa.dataset.velo = 'suave'
    }
    oir(document, 'pointerdown', suavizar, { capture: true })
    oir(document, 'keydown', ((e: KeyboardEvent) => {
      suavizar(e)
      if (e.key !== 'Escape') return
      const enGlobo = e.target instanceof Node && capa.contains(e.target)
      // Con el foco en la página, Escape es de la página (cierra su ventana).
      if (!enGlobo && dialogoAbierto()) return
      e.preventDefault()
      e.stopPropagation()
      salir()
    }) as EventListener, { capture: true })
  }

  const alActuar =
    (tipo: 'clic' | 'lleno' | 'envio'): EventListener =>
    (e) => {
      const av = m?.paso.avanza
      if (!m || !av || av.tipo !== tipo || !(e.target instanceof Element)) return
      const el = e.target.closest<HTMLElement>(av.selector)
      if (!el || (tipo === 'lleno' && !(el as HTMLInputElement).value)) return
      if (btnSig.dataset.fin) acabar(av.navega === true)
      else mover(1)
    }

  // ── Cierre ──────────────────────────────────────────────────────────────

  function felicitar(r: Recorrido) {
    document.querySelector('.ay-cierre')?.remove()
    const hechas = alm.leer().hechas
    const n = recorridos.filter((x) => hechas.includes(x.id)).length
    const sig = sugerido(recorridos, hechas)
    const el = document.createElement('section')
    el.className = 'ay-cierre'
    el.setAttribute('popover', 'manual')
    el.setAttribute('role', 'status')
    el.innerHTML = `
      <span class="ay-cierre-anillo" aria-hidden="true"><svg viewBox="0 0 48 48"><circle class="base" cx="24" cy="24" r="20"/><circle class="arco" cx="24" cy="24" r="20" pathLength="1" style="--hasta:${n / recorridos.length}"/><path pathLength="1" d="M15.5 24.8l6 6L33 18.5"/></svg></span>
      <div class="ay-cierre-texto"><b>Terminaste «${esc(r.titulo)}»</b>
        <span>${sig ? `Sigue «${esc(sig.titulo)}», o vuelve cuando quieras.` : 'Ya hiciste todos. Los puedes repetir desde «Ayuda».'}</span></div>
      <button type="button" class="ay-x" data-cerrar aria-label="Cerrar">${icono.cerrar}</button>
      ${sig ? `<button type="button" class="ay-btn ay-btn-fuerte" data-seguir="${esc(sig.id)}">Seguir</button>` : ''}`
    el.addEventListener('click', (e) => {
      const b = (e.target as Element).closest<HTMLElement>('button')
      if (!b) return
      ocultar(el)
      if (b.dataset.seguir) iniciar(b.dataset.seguir)
    })
    encima(el)
  }

  // ── Arranque ────────────────────────────────────────────────────────────

  function iniciar(id: string) {
    const r = recorridos.find((x) => x.id === id)
    if (!r) return
    document.querySelector('.ay-cierre')?.remove()
    const l = lugar()
    const e = alm.leer()
    const retoma = e.pausada?.id === id && r.pasos[e.pausada.paso] ? e.pausada.paso : null
    const i = retoma ?? pasoInicial(r, l)
    desmontar()
    alm.guardar(empezar(e, id, i, Date.now()))
    vigilar()
    // Si empieza en otra página se va directo: la persona acaba de pedirlo.
    const falta = queFalta(r.pasos[i], l)
    if (falta?.que === 'pagina') return llevar(r.pasos[i])
    pedir()
    // Quien empezó con el teclado sigue con el teclado.
    window.setTimeout(() => btnSig.focus({ preventScroll: true }), 60)
  }

  globo.addEventListener('click', (e) => {
    const b = (e.target as Element).closest<HTMLElement>('button')
    if (!b) return
    if (b.matches('[data-salir]')) salir()
    else if (b.matches('[data-atras]')) mover(-1)
    else if (b.matches('[data-sig]')) mover(1)
    else if (b.matches('[data-llevar]') && m) llevar(m.paso)
  })

  // Al recargar o llegar a otra página con un recorrido abierto.
  if (activo()) {
    vigilar()
    pedir()
    let llegando = false
    try {
      llegando = sessionStorage.getItem(LLEVAR) === '1'
      sessionStorage.removeItem(LLEVAR)
    } catch {
      /* nada que retomar */
    }
    if (llegando) window.setTimeout(() => m && llevar(m.paso), 220)
  } else {
    const e = alm.leer()
    const r = e.reciente ? recorridos.find((x) => x.id === e.reciente) : null
    if (r && (!r.cierreEn || casaRuta(r.cierreEn, lugar().pagina))) {
      alm.guardar({ ...e, reciente: null })
      felicitar(r)
    }
  }

  // Otra pestaña terminó o cerró el recorrido: aquí tampoco sigue.
  alm.alCambiar(() => {
    if (m && !activo()) desmontar()
  })

  return { iniciar, pausarActivo: () => activo() && salir() }
}
