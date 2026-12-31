// Lo que hacen los botones: preguntarle al registro, cambiar una fecha, anotar
// algo nuevo y mandar un aviso de prueba. Solo navegador.

import { diaDeFecha, diaDeInstante } from '../../fecha-co'
import { aDia, aFecha, avisosPara, cuerpoPara, problemaDe, type Anotacion, type TipoAnotable } from '../anotar'
import { posicion } from '../horizonte'
import { ICONO } from '../iconos'
import { estadoPorDias, mechaQuemada, umbralDe } from '../reglas'
import { diaDeSemana, fechaDeDia, fechaLargaDeDia, NOMBRE_ESTADO, situacion } from '../textos'
import type { Ciclo, Vencimiento } from '../tipos'
import { cubrirCelda } from './cobertura'
import { nodo, reducido, trazo } from './dom'
import type { Contexto } from './fichas'
import type { Horizonte } from './horizonte'

type Respuesta = { ok: boolean; datos: Record<string, any> }

const pedir = async (url: string, metodo: string, cuerpo?: unknown): Promise<Respuesta> => {
  try {
    const r = await fetch(url, { method: metodo, headers: cuerpo ? { 'content-type': 'application/json' } : undefined, body: cuerpo ? JSON.stringify(cuerpo) : undefined })
    return { ok: r.ok, datos: await r.json().catch(() => ({})) }
  } catch {
    return { ok: false, datos: { error: 'No hay conexión. Intenta de nuevo.' } }
  }
}

const SCROLL = 'vz-scroll'

export function montarAcciones(raiz: HTMLElement, c: Contexto, horizonte: Horizonte | null): void {
  const hoy = diaDeInstante(c.ahora)
  const porId = (clave: string): Vencimiento | undefined => c.vs.find((v) => v.clave === clave)
  /** `dominio:12`, `servicio:12` y `llave:12` son la misma fila en la base. */
  const numero = (clave: string) => Number(clave.split(':')[1])

  // ── Avisos cortos abajo ──────────────────────────────────────────────────
  const zona = nodo('div', 'vz-toasts')
  zona.setAttribute('role', 'status')
  raiz.append(zona)
  function decir(texto: string, tono: 'bien' | 'mal' | 'espera' = 'bien'): { cambiar: (t: string, k: 'bien' | 'mal' | 'espera') => void } {
    const t = nodo('div', 'vz-toast')
    let adios = 0
    const poner = (texto: string, k: string) => {
      t.dataset.tono = k
      t.replaceChildren(trazo(k === 'espera' ? ICONO.comprobar : k === 'bien' ? ICONO.bien : ICONO.mal, 15, 2.2), nodo('span', '', texto))
      window.clearTimeout(adios)
      if (k !== 'espera') adios = window.setTimeout(() => t.remove(), k === 'mal' ? 7000 : 4500)
    }
    poner(texto, tono)
    zona.append(t)
    if (!reducido()) t.animate([{ opacity: 0, transform: 'translateY(16px) scale(.96)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.22,1,.36,1)' })
    return { cambiar: poner }
  }

  // ── Volver a cargar sin perder el sitio ──────────────────────────────────
  // El desplazamiento es del <main>, no de la ventana, y el navegador no lo recuerda.
  const principal = raiz.closest('main')
  function recargar(ms: number) {
    window.setTimeout(() => {
      try { sessionStorage.setItem(SCROLL, String(principal?.scrollTop ?? 0)) } catch { /* sin memoria: arriba */ }
      location.reload()
    }, ms)
  }
  try {
    const y = sessionStorage.getItem(SCROLL)
    sessionStorage.removeItem(SCROLL)
    if (y && principal) principal.scrollTop = Number(y)
  } catch { /* igual */ }

  /**
   * Enseña la fecha nueva en todos los sitios donde está: quien la cambió desde
   * la lista no ve el Horizonte, y quien la cambió desde ahí no ve la lista.
   */
  function reflejar(v: Vencimiento, dia: number) {
    horizonte?.mover(v.clave, dia)
    const nuevo = { ...v, vence: dia * 86_400_000 }
    const dias = dia - hoy
    const u = umbralDe(v)
    const estado = estadoPorDias(dias, u)
    const uno = (s: string) => raiz.querySelector<HTMLElement>(`${s}[data-clave="${CSS.escape(v.clave)}"]`)

    const fila = uno('.ls-fila')
    if (fila) {
      fila.dataset.estado = estado
      fila.setAttribute('data-senalada', '')
      fila.querySelector<HTMLElement>('.ls-linea')?.style.setProperty('--x', posicion(dias).toFixed(4))
      fila.querySelector('[data-ls-fecha]')!.textContent = fechaDeDia(dia, hoy)
      fila.querySelector('[data-ls-situacion]')!.textContent = situacion(nuevo, dias, c.ahora)
    }
    const carta = uno('.at-carta')
    if (carta) {
      carta.dataset.estado = estado
      carta.toggleAttribute('data-resuelta', estado === 'ok')
      const mecha = carta.querySelector<HTMLElement>('.fr-mecha')
      // La mecha se rebobina: es el alivio de haberlo resuelto, dibujado.
      mecha?.removeAttribute('data-gracia')
      mecha?.setAttribute('data-rebobina', '')
      mecha?.style.setProperty('--q0', mechaQuemada(dias, u).toFixed(3))
      const [desde, hasta] = mecha ? carta.querySelectorAll('.fr-pie > span') : []
      if (desde) desde.textContent = fechaDeDia(dia - u.pronto, hoy)
      if (hasta) hasta.textContent = fechaDeDia(dia, hoy)
      const [numero, unidad] = carta.querySelectorAll('.at-cuanto > *')
      if (numero) numero.textContent = String(Math.abs(dias))
      if (unidad) unidad.textContent = dias < 0 ? 'días vencido' : `${dias === 1 ? 'día' : 'días'} · ${diaDeSemana(dia).slice(0, 3)} ${fechaDeDia(dia, hoy)}`
    }
  }

  // ── Registro ─────────────────────────────────────────────────────────────
  const celdaDe = (id: number) => raiz.querySelector<HTMLElement>(`.cb-celda[data-servicio="${id}"]`)
  async function consultar(clave: string, solo = true): Promise<'cambio' | 'igual' | 'mal'> {
    const id = numero(clave)
    const v = c.vs.find((x) => x.tipo === 'dominio' && x.id === id)
    const celda = celdaDe(id)
    celda?.setAttribute('data-preguntando', '')
    const t = solo ? decir('Preguntando al registro…', 'espera') : null
    const { ok, datos } = await pedir(`/api/admin/services/${id}/refresh-expiry`, 'POST')
    celda?.removeAttribute('data-preguntando')
    if (!ok) {
      t?.cambiar(datos.error ?? 'El registro no respondió.', 'mal')
      return 'mal'
    }
    if (celda) cubrirCelda(celda)
    const ms = Date.parse(datos.renewalDate)
    const dia = Number.isNaN(ms) ? null : diaDeFecha(ms)
    const f = dia == null ? '' : fechaDeDia(dia, hoy)
    const nuevo = v?.vence == null || Boolean(datos.cambio)
    t?.cambiar(nuevo ? `${datos.domain}: la fecha es el ${f}. Quedó guardada.` : `${datos.domain}: confirmado, vence el ${f}.`, 'bien')
    if (nuevo && v && dia != null) reflejar(v, dia)
    if (solo) recargar(nuevo ? 2600 : 2200)
    return nuevo ? 'cambio' : 'igual'
  }

  async function consultarTodos(boton: HTMLElement) {
    // De uno en uno: el registro corta a quien le pregunta por muchos a la vez.
    const celdas = [...raiz.querySelectorAll<HTMLElement>('.cb-celda[data-servicio]')]
    boton.setAttribute('aria-busy', 'true')
    const t = decir(`Preguntando por ${celdas.length} dominios…`, 'espera')
    const n = { cambio: 0, igual: 0, mal: 0 }
    for (const [i, x] of celdas.entries()) {
      t.cambiar(`Preguntando al registro, ${i + 1} de ${celdas.length}…`, 'espera')
      n[await consultar(`dominio:${x.dataset.servicio}`, false)]++
    }
    boton.removeAttribute('aria-busy')
    const partes = [n.igual && `${n.igual} ${n.igual === 1 ? 'confirmado' : 'confirmados'}`, n.cambio && `${n.cambio} con fecha nueva`, n.mal && `${n.mal} sin respuesta`].filter(Boolean)
    t.cambiar(`${partes.join(', ')}.`, n.mal === celdas.length ? 'mal' : 'bien')
    if (n.igual + n.cambio) recargar(2400)
  }

  // ── Aviso de prueba ──────────────────────────────────────────────────────
  const CANAL: Record<string, string> = { ntfy: 'celular', push: 'celular', email: 'correo' }
  async function probar(boton: HTMLElement) {
    boton.setAttribute('aria-busy', 'true')
    const t = decir('Enviando…', 'espera')
    const { ok, datos } = await pedir('/api/cron/domain-check', 'PUT')
    boton.removeAttribute('aria-busy')
    const r = (datos.results ?? []) as { channel: string; ok: boolean; skipped?: boolean }[]
    const llegaron = r.filter((x) => x.ok && !x.skipped).map((x) => CANAL[x.channel] ?? x.channel)
    if (!ok) return t.cambiar(datos.error ?? 'No se pudo enviar.', 'mal')
    if (!llegaron.length) return t.cambiar(r.some((x) => !x.ok && !x.skipped) ? 'El servicio de avisos no lo recibió.' : 'No hay ningún canal conectado.', 'mal')
    t.cambiar(`Enviado al ${[...new Set(llegaron)].join(' y al ')}. Debe llegar en unos segundos.`, 'bien')
    horizonte?.timbrar('Prueba de avisos. Si esto suena en tu celular, el canal funciona.')
  }

  // ── Formulario ───────────────────────────────────────────────────────────
  const caja = raiz.querySelector<HTMLDialogElement>('[data-anotar]')
  const form = caja?.querySelector<HTMLFormElement>('[data-formulario]')
  let editando: Vencimiento | null = null

  const campo = <T extends HTMLInputElement | HTMLSelectElement>(n: string) => form!.elements.namedItem(n) as T
  const leer = (): Anotacion => ({
    tipo: editando ? (editando.tipo as TipoAnotable) : ((form!.elements.namedItem('tipo') as RadioNodeList).value as TipoAnotable),
    nombre: editando?.nombre ?? campo('nombre').value,
    proyecto: Number(campo('proyecto').value) || null,
    fecha: campo('fecha').value,
    auto: editando ? editando.auto : campo<HTMLInputElement>('auto').checked,
    ciclo: (editando?.ciclo ?? campo('ciclo').value) as Ciclo,
    costo: campo('costo').value,
    moneda: campo('moneda').value as 'USD' | 'COP',
    donde: campo('donde').value,
  })

  const ROTULO: Record<TipoAnotable, [string, string, string]> = {
    dominio: ['Dominio', 'tusitio.com', 'Dónde se renueva'],
    llave: ['Nombre', 'API de correo', 'De qué servicio es'],
    servicio: ['Nombre', 'Hosting', 'Quién lo cobra'],
  }

  function repintar() {
    const a = leer()
    for (const n of form!.querySelectorAll<HTMLElement>('[data-solo-nuevo], [data-para]')) {
      n.hidden = (editando != null && n.hasAttribute('data-solo-nuevo')) || (n.dataset.para != null && !n.dataset.para.split(' ').includes(a.tipo))
    }
    const [rotulo, ejemplo, donde] = ROTULO[a.tipo]
    form!.querySelector('[data-an-rotulo]')!.textContent = rotulo
    form!.querySelector('[data-an-donde]')!.textContent = donde
    campo<HTMLInputElement>('nombre').placeholder = ejemplo

    const previa = form!.querySelector<HTMLElement>('[data-previa]')!
    const marca = form!.querySelector<HTMLElement>('[data-an-marca]')!
    const dia = a.fecha ? aDia(a.fecha) : null
    marca.dataset.tipo = a.tipo
    const texto = form!.querySelector('[data-an-aviso]')!
    if (dia == null) {
      previa.dataset.estado = 'ok'
      marca.toggleAttribute('data-sin-fecha', true)
      texto.textContent = a.tipo === 'dominio' ? 'Al guardar se busca la fecha en el registro.' : 'Pon la fecha y aquí verás qué días avisa.'
      return
    }
    marca.removeAttribute('data-sin-fecha')
    marca.style.setProperty('--x', String(posicion(dia - hoy)))
    const u = umbralDe({ tipo: a.tipo, ciclo: a.tipo === 'servicio' ? a.ciclo : null, auto: a.tipo === 'llave' ? false : a.auto })
    const estado = estadoPorDias(dia - hoy, u)
    previa.dataset.estado = estado
    const yaSono = editando?.marca ? c.marcas[editando.marca] : undefined
    const dias = avisosPara(a, dia, c.ahora, yaSono).map((d) => (d <= hoy ? 'en el próximo chequeo' : `el ${fechaDeDia(d, hoy)}`))
    const lista = dias.length > 1 ? `${dias.slice(0, -1).join(', ')} y ${dias.at(-1)}` : dias[0]
    texto.textContent = `${NOMBRE_ESTADO[estado]}. ${lista ? `Avisará ${lista}.` : u.avisa ? 'Ya avisó, y no vuelve a sonar si no empeora.' : 'No avisa: se cobra solo todos los meses.'}`
  }

  function abrirForm(v: Vencimiento | null, proyecto?: number | null, tipo?: TipoAnotable) {
    if (!caja || !form) return
    form.reset()
    editando = v
    form.querySelector('[data-an-titulo]')!.textContent = v ? `Cambiar la fecha de ${v.nombre}` : 'Anotar algo que vence'
    form.querySelector('[data-an-guardar]')!.textContent = v ? 'Cambiar la fecha' : 'Guardar'
    mostrarError(null)
    if (v?.vence != null) campo('fecha').value = aFecha(diaDeFecha(v.vence))
    if (tipo) (form.elements.namedItem('tipo') as RadioNodeList).value = tipo
    if (proyecto) campo('proyecto').value = String(proyecto)
    repintar()
    caja.showModal()
    ;(v ? campo('fecha') : campo('nombre')).focus()
  }

  function mostrarError(texto: string | null) {
    const e = form!.querySelector<HTMLElement>('[data-an-error]')!
    e.hidden = !texto
    e.textContent = texto ?? ''
    if (texto && !reducido()) e.animate([{ transform: 'translateX(-5px)' }, { transform: 'translateX(4px)' }, { transform: 'translateX(-2px)' }, { transform: 'none' }], { duration: 260 })
  }

  if (caja && form) {
    form.addEventListener('input', () => { mostrarError(null); repintar() })
    form.addEventListener('change', repintar)
    caja.addEventListener('click', (e) => {
      // Clic en el fondo oscuro, que es del propio <dialog>.
      if (e.target === caja || (e.target as Element).closest('[data-an-cerrar]')) caja.close()
    })
    form.addEventListener('submit', async (e) => {
      e.preventDefault()
      const a = leer()
      const problema = editando ? (a.fecha ? null : 'Elige una fecha.') : problemaDe(a)
      if (problema) return mostrarError(problema)
      const boton = form.querySelector<HTMLButtonElement>('[data-an-guardar]')!
      boton.disabled = true
      const v = editando
      const { ok, datos } = v
        ? await pedir('/api/admin/costs', 'PUT', { id: v.id, renewalDate: a.fecha })
        : await pedir('/api/admin/costs', 'POST', cuerpoPara(a))
      boton.disabled = false
      if (!ok) return mostrarError(datos.error ?? 'No se pudo guardar.')
      caja.close()
      const dia = a.fecha ? aDia(a.fecha) : null
      if (v && dia != null) {
        reflejar(v, dia)
        decir(`${v.nombre}: ahora vence el ${fechaLargaDeDia(dia)}.`)
      } else decir(`${a.nombre.trim()} quedó anotado.`)
      recargar(v ? 2200 : 1200)
    })
  }

  // ── Quién llama a qué ────────────────────────────────────────────────────
  document.addEventListener('click', (e) => {
    const b = (e.target as Element).closest<HTMLElement>('[data-accion]')
    if (!b || !raiz.contains(b) || b.getAttribute('aria-busy') === 'true') return
    const id = b.dataset.id ?? ''
    switch (b.dataset.accion) {
      case 'consultar':
        // Dos toques seguidos no son dos preguntas al registro.
        b.setAttribute('aria-busy', 'true')
        return void consultar(id).finally(() => b.removeAttribute('aria-busy'))
      case 'consultar-todos': return void consultarTodos(b)
      case 'probar': return void probar(b)
      case 'fecha': {
        const n = numero(id)
        const v = porId(id) ?? c.vs.find((x) => (x.tipo === 'servicio' || x.tipo === 'dominio' || x.tipo === 'llave') && x.id === n)
        // Una fila sin fecha no está entre los vencimientos: se arma lo justo para editarla.
        const suelta = c.sinFecha.find((x) => x.id === n)
        return abrirForm(v ?? (suelta ? { clave: `${suelta.tipo}:${n}`, tipo: suelta.tipo, id: n, nombre: suelta.nombre, carril: '', vence: null, auto: suelta.auto, ciclo: suelta.ciclo, marca: null, enlace: '' } : null))
      }
      case 'anotar': {
        const fila = id.startsWith('carril:') ? c.cobertura.find((x) => x.carril.clave === id.slice(7)) : undefined
        abrirForm(null, fila?.carril.proyectoId, 'dominio')
        const sitio = fila?.celdas.dominio.arreglo?.sitio
        if (sitio) { campo('nombre').value = sitio; repintar() }
      }
    }
  })
}
