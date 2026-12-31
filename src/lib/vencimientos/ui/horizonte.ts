// El motor del Horizonte: mueve las marcas que pintó el servidor cuando se
// adelanta el tiempo. Solo navegador.
//
// No decide nada: estados, avisos y renovaciones salen de los mismos módulos
// puros que usan la página y el chequeo diario.

import { diaDeInstante } from '../../fecha-co'
import { textoAviso } from '../avisos'
import { acomodar, altoCarril, anillo, filas, nivelesDe, posicion } from '../horizonte'
import { estadoPorDias, umbralDe } from '../reglas'
import { simular, venceEn } from '../simulacion'
import { diaDeSemana, fechaDeDia, plural } from '../textos'
import type { Carril, Estado, Marcas, Vencimiento } from '../tipos'
import { alVerse, nodo, pausarSiNoSeVe, reducido } from './dom'

export type DatosHorizonte = { ahora: number; rango: number; marcas: Marcas; vs: Vencimiento[]; carriles: Carril[] }

export type Situacion = { v: Vencimiento; dia: number; vence: number | null; dias: number | null; estado: Estado }

export type Horizonte = {
  /** Días adelantados ahora mismo. */
  dia: () => number
  /** Cómo está algo en el día que se esté mirando, que puede no ser hoy. */
  de: (clave: string) => Situacion | null
  /** Dibuja la regla entre hoy y la marca; null la quita. */
  medir: (clave: string | null) => void
  irA: (dia: number) => void
  /** Lleva una marca a su fecha nueva, recién guardada. */
  mover: (clave: string, dia: number) => void
  /** Suena el celular dibujado: el aviso de prueba de verdad acaba de salir. */
  timbrar: (texto: string) => void
}

type Marca = {
  v: Vencimiento
  el: HTMLElement
  cuerpo: HTMLElement
  resto: SVGCircleElement
  /** Día en que vence según el calendario simulado. */
  vence: number | null
  x: number
  salto: { desde: number; t0: number } | null
  /** Lo que dirá la placa del próximo salto, si no es una renovación. */
  letrero?: string
  estado: Estado
}
type AvisoSim = { id: string; dia: number; estado: Estado; texto: string }

const DIA_MS = 86_400_000
/** Ancho que ocupa una marca con su anillo; menos que esto entre dos, y se tapan. */
const ANCHO_MARCA = 33
const SALTO_MS = 720
/** Días por segundo al reproducir, y cuánto se detiene cuando suena el celular. */
const VELOCIDAD = 7
const PAUSA_AVISO_MS = 900

const suave = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2)

export function montarHorizonte(raiz: HTMLElement): Horizonte | null {
  const crudo = raiz.querySelector('#hz-datos')?.textContent
  if (!crudo) return null
  const datos = JSON.parse(crudo) as DatosHorizonte
  const { ahora, rango, marcas: marcasAviso, vs, carriles } = datos
  const hoy = diaDeInstante(ahora)
  const $ = <T extends Element = HTMLElement>(s: string) => raiz.querySelector<T>(s)!

  const mapa = $('[data-mapa]')
  const entrada = $<HTMLInputElement>('[data-dia-rango]')
  const cinta = $('[data-cinta]')
  const tallos = $('[data-tallos]')
  const globo = $('[data-globo]')
  const play = $<HTMLButtonElement>('[data-play]')
  const volver = $<HTMLButtonElement>('[data-volver]')
  const conFalla = $<HTMLInputElement>('[data-falla]')
  const celular = $('[data-celular]')
  const lista = $<HTMLOListElement>('[data-avisos]')
  const rotuloHoy = $('[data-rotulo="hoy"]')

  const porClave = new Map(vs.map((v) => [v.clave, v]))
  const marcas: Marca[] = [...raiz.querySelectorAll<HTMLElement>('.hz-marca')].flatMap((el) => {
    const v = porClave.get(el.dataset.clave ?? '')
    if (!v) return []
    return [{ v, el, cuerpo: el.querySelector<HTMLElement>('.hz-cuerpo-marca')!, resto: el.querySelector<SVGCircleElement>('.hz-anillo-resto')!, vence: venceEn(v, hoy, hoy), x: 0, salto: null, estado: el.dataset.estado as Estado }]
  })
  const enCarril = new Map(carriles.map((c) => [c.clave, marcas.filter((m) => m.v.carril === c.clave)]))

  // ── Estado del tiempo ────────────────────────────────────────────────────
  let falla = false
  let objetivo = 0
  let actual = 0
  let entero = 0
  let avisos: AvisoSim[] = []
  let andando = false
  let reanuda = 0
  let previo = 0
  let cuadro = 0
  let visible = true
  let llegada: { t0: number; desde: number; dura: number } | null = null
  let filtro: Estado | null = null

  const calcularAvisos = () => {
    avisos = simular(vs, marcasAviso, ahora, rango, falla).flatMap((s) =>
      s.avisos.map((a) => ({ id: `${s.dia}:${a.v.clave}`, dia: s.dia, estado: a.estado, texto: textoAviso(a, ahora + s.dia * DIA_MS) }))
    )
  }
  calcularAvisos()

  // ── Alto de los carriles según el ancho de verdad ────────────────────────
  let separacion = 0.048
  function medirCarriles() {
    const ancho = raiz.querySelector<HTMLElement>('.hz-pista')?.clientWidth ?? 0
    if (!ancho) return
    separacion = ANCHO_MARCA / ancho
    for (const [clave, suyas] of enCarril) {
      const en = (d: number, f: boolean) => suyas.map((m) => ({ clave: m.v.clave, x: xEn(m.v, d, f) }))
      const cuantas = (d: number, f: boolean) => nivelesDe(filas(en(d, f), separacion))
      let peor = 1
      for (const f of [false, true]) for (let d = 0; d <= rango; d += 3) peor = Math.max(peor, cuantas(d, f))
      const alto = altoCarril(cuantas(0, false), peor)
      const el = raiz.querySelector<HTMLElement>(`[data-carril="${CSS.escape(clave)}"]`)
      if (el) { el.style.setProperty('--alto', String(alto)); el.dataset.alto = String(alto) }
    }
    acomodarTodo()
  }

  function xEn(v: Vencimiento, d: number, f: boolean): number {
    const vence = venceEn(v, hoy, hoy + Math.max(0, Math.floor(d + 1e-4)), f)
    return posicion(vence == null ? 0 : vence - hoy - d)
  }

  function acomodarTodo() {
    for (const [clave, suyas] of enCarril) {
      const alto = Number(raiz.querySelector<HTMLElement>(`[data-carril="${CSS.escape(clave)}"]`)?.dataset.alto ?? 1)
      const ys = acomodar(suyas.map((m) => ({ clave: m.v.clave, x: xEn(m.v, actual, falla) })), separacion, alto)
      for (const m of suyas) m.el.style.setProperty('--y', `${ys.get(m.v.clave) ?? 0}px`)
    }
  }

  // ── Efectos al cruzar ────────────────────────────────────────────────────
  function destellar(m: Marca, d: number) {
    if (reducido() || !visible) return
    const aro = nodo('span', 'hz-destello')
    m.cuerpo.append(aro)
    aro.animate([{ transform: 'scale(1)', opacity: 1 }, { transform: 'scale(2.5)', opacity: 0 }], { duration: 650, easing: 'cubic-bezier(.22,1,.36,1)' }).finished.finally(() => aro.remove())
    const hito = raiz.querySelector<HTMLElement>(`.hz-hito[data-l="${d <= 0 ? 0 : d <= 7 ? 7 : 30}"]`)
    if (!hito || hito.classList.contains('cruzando')) return
    hito.classList.add('cruzando')
    window.setTimeout(() => hito.classList.remove('cruzando'), 700)
  }

  function saltar(m: Marca, ganados: number, t: number) {
    m.salto = { desde: m.x, t0: t }
    if (reducido() || !visible) return
    m.cuerpo.animate([{ translate: '0 0' }, { translate: '0 -34px', offset: 0.45 }, { translate: '0 0' }], { duration: SALTO_MS, easing: 'ease-in-out' })
    const letrero = m.letrero
    m.letrero = undefined
    if (ganados <= 0 && !letrero) return
    // Un certificado no gana "un mes": se cambia por otro antes de que venza.
    const placa = nodo('span', 'hz-renovado', letrero ?? (m.v.tipo === 'certificado' ? 'renovado' : `+${ganados > 350 ? '1 año' : ganados > 88 ? '3 meses' : '1 mes'}`))
    m.cuerpo.append(placa)
    placa.animate([{ opacity: 0, translate: '0 8px' }, { opacity: 1, translate: '0 0', offset: 0.2 }, { opacity: 1, translate: '0 0', offset: 0.75 }, { opacity: 0, translate: '0 -6px' }], { duration: 1900 }).finished.finally(() => placa.remove())
  }

  // ── Pintar un instante ───────────────────────────────────────────────────
  function pintar(t: number) {
    const nuevo = Math.max(0, Math.floor(actual + 1e-4))
    const conteo: Record<Estado, number> = { overdue: 0, critical: 0, soon: 0, ok: 0 }
    for (const m of marcas) {
      const vence = venceEn(m.v, hoy, hoy + nuevo, falla)
      if (vence !== m.vence) {
        saltar(m, (vence ?? 0) - (m.vence ?? 0), t)
        m.vence = vence
      }
      const meta = posicion(vence == null ? 0 : vence - hoy - actual)
      if (m.salto) {
        const p = reducido() ? 1 : Math.min(1, (t - m.salto.t0) / SALTO_MS)
        m.x = m.salto.desde + (meta - m.salto.desde) * suave(p)
        if (p >= 1) m.salto = null
      } else m.x = meta
      m.el.style.setProperty('--x', m.x.toFixed(4))

      const u = umbralDe(m.v)
      const dias = vence == null ? null : vence - hoy - (actual < 0 ? Math.round(actual) : nuevo)
      const estado: Estado = m.v.salud === 'caido' ? 'overdue' : m.v.salud === 'lento' ? 'soon' : dias == null ? 'ok' : estadoPorDias(dias, u)
      conteo[estado]++
      if (dias != null) m.resto.setAttribute('stroke-dasharray', `${anillo(dias / Math.max(1, u.pronto))} 100`)
      if (estado !== m.estado) {
        const empeora = estado !== 'ok' && (m.estado === 'ok' || estado === 'overdue' || m.estado === 'soon')
        m.estado = estado
        m.el.dataset.estado = estado
        if (empeora) destellar(m, dias ?? 0)
        if (filtro) m.el.toggleAttribute('data-elegida', estado === filtro)
      }
    }
    for (const [e, n] of Object.entries(conteo)) {
      const b = raiz.querySelector(`[data-n="${e}"]`)
      if (b && b.textContent !== String(n)) b.textContent = String(n)
    }

    const p = Math.min(1, Math.max(0, actual / rango))
    cinta.style.setProperty('--p', p.toFixed(4))
    const diaRotulo = Math.round(actual)
    rotuloHoy.textContent = diaRotulo === 0 ? 'Hoy' : fechaDeDia(hoy + diaRotulo, hoy)
    if (nuevo !== entero) cambiarDia(nuevo)
  }

  // ── El celular y la cinta, cuando cambia el día ──────────────────────────
  function cambiarDia(nuevo: number) {
    const antes = entero
    entero = nuevo
    acomodarTodo()
    $('[data-pantalla-dia]').textContent = `${diaDeSemana(hoy + nuevo)}, ${fechaDeDia(hoy + nuevo, hoy)}`
    volver.disabled = nuevo === 0
    raiz.toggleAttribute('data-simulando', nuevo > 0)
    const suenan = nuevo > antes ? avisos.filter((a) => a.dia > antes && a.dia <= nuevo) : []
    pintarTallos(suenan.map((a) => a.dia))
    pintarAvisos()
    if (suenan.length && visible && !reducido()) {
      celular.classList.remove('vibrando')
      void celular.offsetWidth
      celular.classList.add('vibrando')
    }
  }

  function pintarTallos(suenan: number[] = []) {
    for (const i of tallos.children as Iterable<HTMLElement>) {
      const d = Number(i.dataset.dia)
      i.toggleAttribute('data-sono', entero > 0 && d <= entero)
      if (suenan.includes(d) && !reducido()) {
        i.classList.add('sonando')
        window.setTimeout(() => i.classList.remove('sonando'), 700)
      }
    }
  }

  function rehacerTallos() {
    tallos.replaceChildren(
      ...avisos.map((a) => {
        const i = nodo('i')
        i.style.setProperty('--d', (a.dia / rango).toFixed(4))
        i.dataset.estado = a.estado
        i.dataset.dia = String(a.dia)
        if (!reducido()) i.animate([{ transform: 'scaleY(0)' }, { transform: 'none' }], { duration: 420, delay: Math.min(300, a.dia * 6), fill: 'backwards', easing: 'cubic-bezier(.34,1.56,.64,1)' })
        return i
      })
    )
    pintarTallos()
  }

  function pintarAvisos() {
    // En hoy se ve lo que viene; al adelantar, lo que ya habría llegado.
    const futuro = entero === 0
    const visibles = futuro ? avisos.slice(0, 3) : avisos.filter((a) => a.dia <= entero).slice(-4).reverse()
    const ultimos = visibles.filter((a) => a.dia === entero).length
    $('[data-pantalla-nota]').textContent = futuro
      ? visibles.length ? 'Lo que viene' : 'Sin avisos en los próximos 4 meses'
      : ultimos ? (ultimos === 1 ? 'Un aviso hoy' : `${ultimos} avisos hoy`) : visibles.length ? 'Hoy no suena nada' : 'Todavía nada'

    const previos = new Map([...lista.children].map((li) => [(li as HTMLElement).dataset.id ?? '', { li: li as HTMLElement, top: (li as HTMLElement).offsetTop }]))
    const nuevos = visibles.map((a) => {
      const id = `${futuro ? 'f' : 'r'}${a.id}`
      const viejo = previos.get(id)?.li
      if (viejo) return viejo
      const li = nodo('li', 'hz-aviso')
      li.dataset.id = id
      li.dataset.estado = a.estado
      li.toggleAttribute('data-futuro', futuro)
      li.append(nodo('span', 'hz-aviso-dia', a.dia === 0 ? 'Próximo chequeo' : fechaDeDia(hoy + a.dia, hoy)), nodo('span', 'hz-aviso-texto', a.texto))
      return li
    })
    lista.replaceChildren(...nuevos)
    if (reducido() || !visible) return
    nuevos.forEach((li, i) => {
      const antes = previos.get(li.dataset.id ?? '')
      if (antes) {
        const dy = antes.top - li.offsetTop
        if (dy) li.animate([{ transform: `translateY(${dy}px)` }, { transform: 'none' }], { duration: 380, easing: 'cubic-bezier(.22,1,.36,1)' })
      } else {
        li.animate([{ opacity: 0, transform: futuro ? 'translateY(8px)' : 'translateY(-22px) scale(.94)' }, { opacity: 1, transform: 'none' }], { duration: 420, delay: futuro ? i * 60 : 0, fill: 'backwards', easing: 'cubic-bezier(.22,1,.36,1)' })
      }
    })
  }

  // ── Bucle: solo corre mientras algo se mueve ─────────────────────────────
  function paso(t: number) {
    cuadro = 0
    const dt = Math.min(64, t - previo)
    previo = t
    if (llegada) {
      const p = Math.min(1, (t - llegada.t0) / llegada.dura)
      actual = llegada.desde * (1 - p) ** 3
      if (p >= 1) { llegada = null; actual = 0 }
    } else {
      if (andando && t >= reanuda) {
        const siguiente = avisos.find((a) => a.dia > objetivo + 1e-3)?.dia
        let meta = objetivo + (VELOCIDAD * dt) / 1000
        if (siguiente != null && meta >= siguiente) {
          meta = siguiente
          reanuda = t + PAUSA_AVISO_MS
        }
        objetivo = Math.min(rango, meta)
        entrada.value = String(Math.round(objetivo))
        anunciar()
        if (objetivo >= rango) detener()
      }
      actual += (objetivo - actual) * (1 - Math.exp(-dt / 110))
      if (Math.abs(objetivo - actual) < 0.012) actual = objetivo
    }
    pintar(t)
    if (llegada || andando || actual !== objetivo || marcas.some((m) => m.salto)) pedir()
  }
  function pedir() {
    if (cuadro) return
    if (!previo) previo = performance.now()
    cuadro = requestAnimationFrame(paso)
  }
  function mover(d: number) {
    objetivo = d
    if (reducido()) { actual = d; pintar(performance.now()); return }
    previo = performance.now()
    pedir()
  }

  function anunciar() {
    const d = Number(entrada.value)
    entrada.setAttribute('aria-valuetext', d === 0 ? 'Hoy' : `${fechaDeDia(hoy + d, hoy)}, dentro de ${plural(d, 'día')}`)
  }

  // ── Reproducir ───────────────────────────────────────────────────────────
  let reloj = 0
  function detener() {
    andando = false
    window.clearInterval(reloj)
    play.removeAttribute('data-andando')
    play.setAttribute('aria-label', 'Adelantar el tiempo solo')
  }
  function arrancar() {
    if (objetivo >= rango) { objetivo = 0; actual = 0 }
    andando = true
    llegada = null
    reanuda = 0
    play.setAttribute('data-andando', '')
    play.setAttribute('aria-label', 'Pausar')
    if (reducido()) {
      // Sin movimiento, el tiempo avanza a saltos de aviso en aviso.
      const saltarAlSiguiente = () => {
        const s = avisos.find((a) => a.dia > entero)?.dia
        if (s == null) return detener()
        entrada.value = String(s)
        anunciar()
        mover(s)
      }
      saltarAlSiguiente()
      reloj = window.setInterval(saltarAlSiguiente, 1800)
      return
    }
    previo = performance.now()
    pedir()
  }

  play.addEventListener('click', () => (andando ? detener() : arrancar()))
  entrada.addEventListener('input', () => {
    detener()
    llegada = null
    anunciar()
    mover(Number(entrada.value))
  })
  volver.addEventListener('click', () => {
    detener()
    entrada.value = '0'
    anunciar()
    mover(0)
    entrada.focus({ preventScroll: true })
  })
  conFalla.addEventListener('change', () => {
    falla = conFalla.checked
    raiz.toggleAttribute('data-falla', falla)
    calcularAvisos()
    rehacerTallos()
    pintarAvisos()
    acomodarTodo()
    previo = performance.now()
    if (reducido()) pintar(previo)
    else { pintar(previo); pedir() }
  })

  // ── Qué suena ese día, al pasar por la cinta ─────────────────────────────
  cinta.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return
    const r = tallos.getBoundingClientRect()
    const d = ((e.clientX - r.left) / r.width) * rango
    // El más cercano, sin exigir puntería sobre un tallo de dos píxeles.
    let cerca: AvisoSim | null = null
    for (const a of avisos) if (!cerca || Math.abs(a.dia - d) < Math.abs(cerca.dia - d)) cerca = a
    if (!cerca || (Math.abs(cerca.dia - d) / rango) * r.width > 16) { globo.hidden = true; return }
    if (globo.dataset.dia !== String(cerca.dia) || globo.hidden) {
      const dia = cerca.dia
      globo.dataset.dia = String(dia)
      globo.style.setProperty('--g', (dia / rango).toFixed(4))
      globo.replaceChildren(
        nodo('b', '', dia === 0 ? 'En el próximo chequeo' : `${diaDeSemana(hoy + dia)}, ${fechaDeDia(hoy + dia, hoy)}`),
        ...avisos.filter((a) => a.dia === dia).map((a) => { const s = nodo('span', '', a.texto); s.dataset.estado = a.estado; return s })
      )
      globo.hidden = false
    }
  })
  cinta.addEventListener('pointerleave', () => { globo.hidden = true })

  // ── Resaltar un estado ───────────────────────────────────────────────────
  for (const b of raiz.querySelectorAll<HTMLElement>('[data-resaltar]')) {
    b.addEventListener('click', () => {
      const e = b.dataset.resaltar as Estado
      filtro = filtro === e ? null : e
      mapa.toggleAttribute('data-filtro', !!filtro)
      for (const m of marcas) m.el.toggleAttribute('data-elegida', m.estado === filtro)
      for (const o of raiz.querySelectorAll<HTMLElement>('[data-resaltar]')) o.setAttribute('aria-pressed', String(o.dataset.resaltar === filtro))
    })
  }

  // ── La regla entre hoy y una marca ───────────────────────────────────────
  let trazos: HTMLElement[] = []
  function medir(clave: string | null) {
    trazos.forEach((n) => n.remove())
    trazos = []
    mapa.removeAttribute('data-midiendo')
    for (const c of raiz.querySelectorAll('.hz-carril[data-encendido]')) c.removeAttribute('data-encendido')
    const m = clave ? marcas.find((x) => x.v.clave === clave) : null
    if (!m) return
    const pista = m.el.closest<HTMLElement>('.hz-pista')
    if (!pista) return
    mapa.setAttribute('data-midiendo', '')
    pista.closest('.hz-carril')?.setAttribute('data-encendido', '')
    if (m.vence == null) return
    const dias = m.vence - hoy - entero
    const cero = posicion(0)
    const y = m.el.style.getPropertyValue('--y')
    const regla = nodo('span', 'hz-regla')
    regla.dataset.estado = m.estado
    regla.style.cssText = `--desde:${Math.min(cero, m.x)};--ancho:${Math.abs(m.x - cero)};--y:${y};--origen:${m.x < cero ? '100%' : '0'}`
    const etiqueta = dias === 0 ? 'hoy' : plural(Math.abs(dias), 'día')
    regla.append(nodo('b', '', etiqueta))
    regla.toggleAttribute('data-corta', Math.abs(m.x - cero) * pista.clientWidth < 96)
    trazos.push(regla)
    // Dónde y cuándo cruza cada umbral que le toca.
    const u = umbralDe(m.v)
    for (const [d, x] of [[u.pronto, posicion(u.pronto)], [u.critico, posicion(u.critico)]] as const) {
      if (d <= 0 || Math.abs(x - m.x) * pista.clientWidth < 30) continue
      const dia = m.vence - d
      const c = nodo('span', 'hz-cruce', fechaDeDia(dia, hoy))
      c.style.cssText = `--x:${x};--y:${y}`
      c.toggleAttribute('data-hecho', dia <= hoy + entero)
      trazos.push(c)
    }
    pista.append(...trazos)
  }

  // ── Arranque ─────────────────────────────────────────────────────────────
  pausarSiNoSeVe(raiz, (v) => { visible = v })
  medirCarriles()
  let anchoPrevio = raiz.clientWidth
  new ResizeObserver(() => {
    if (raiz.clientWidth === anchoPrevio) return
    anchoPrevio = raiz.clientWidth
    medir(null)
    medirCarriles()
  }).observe(raiz)

  const cuenta = $('[data-cuenta]')
  window.setInterval(() => cuenta.style.setProperty('--fraccion', String((((Date.now() - 5 * 3_600_000) % DIA_MS) / DIA_MS).toFixed(4))), 60_000)

  if (!reducido()) {
    // La entrada también es la simulación: el tiempo llega corriendo desde hace
    // dos meses y cada marca cruza sus umbrales de camino a donde está hoy.
    alVerse(mapa, () => {
      if (objetivo !== 0 || andando) return
      llegada = { t0: performance.now(), desde: -58, dura: 1900 }
      previo = performance.now()
      pedir()
    }, 0.1)
  }

  const irA = (d: number) => {
    detener()
    entrada.value = String(d)
    anunciar()
    mover(d)
  }

  return {
    dia: () => entero,
    de: (clave) => {
      const m = marcas.find((x) => x.v.clave === clave)
      return m ? { v: m.v, dia: entero, vence: m.vence, dias: m.vence == null ? null : m.vence - hoy - entero, estado: m.estado } : null
    },
    medir,
    irA,
    mover: (clave, dia) => {
      const m = marcas.find((x) => x.v.clave === clave)
      if (!m) return
      irA(0)
      m.v.vence = dia * DIA_MS
      m.letrero = fechaDeDia(dia, hoy)
      calcularAvisos()
      rehacerTallos()
      pintarAvisos()
      acomodarTodo()
      previo = performance.now()
      pintar(previo)
      if (!reducido()) pedir()
    },
    timbrar: (texto) => {
      const li = nodo('li', 'hz-aviso')
      li.dataset.id = 'prueba'
      li.dataset.estado = 'soon'
      li.append(nodo('span', 'hz-aviso-dia', 'Ahora'), nodo('span', 'hz-aviso-texto', texto))
      lista.querySelector('[data-id="prueba"]')?.remove()
      lista.prepend(li)
      window.setTimeout(() => pintarAvisos(), 8000)
      if (reducido()) return
      li.animate([{ opacity: 0, transform: 'translateY(-22px) scale(.94)' }, { opacity: 1, transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.22,1,.36,1)' })
      celular.classList.remove('vibrando')
      void celular.offsetWidth
      celular.classList.add('vibrando')
    },
  }
}
