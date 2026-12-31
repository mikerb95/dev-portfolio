// Hilo de la caja "Pregunta o busca algo" del dashboard: manda la pregunta a
// /api/admin/asistente, lee la transmisión en vivo (SSE) y la pinta por
// turnos: la pregunta, los pasos que da el asistente, la respuesta y, si
// propone crear algo, la tarjeta para aprobarlo.
//
// Todo se construye con nodos y textContent, nunca con innerHTML: la respuesta
// la escribe un modelo que leyó mensajes de terceros, y un enlace o una
// etiqueta inyectados en su texto no pueden convertirse en HTML del panel.
//
// Solo navegador.

import { clienteParecido } from '../../lib/alta-cliente-reglas'
import type { VistaAlta } from '../../lib/asistente/escrituras/alta-cliente'
import type { VistaCambio } from '../../lib/asistente/escrituras/cambio'
import { tomarDelChat, type CampoTarjeta, type DatosTarjeta, type ErroresTarjeta } from '../../lib/asistente/escrituras/campos'

export type VistaCuenta = {
  tipo: 'cuenta_cobro'
  cliente: { id: number; nombre: string }
  proyecto: { id: number; titulo: string } | null
  concepto: string
  ciudad: string | null
  vence: string | null
  periodo: { desde: string | null; hasta: string | null } | null
  lineas: { descripcion: string; cantidad: number; valorUnitario: string; total: string }[]
  subtotal: { texto: string }
  retenciones: { nombre: string; valor: { texto: string }; aplicada: boolean; motivo: string | null }[]
  neto: { texto: string }
  faltantesParaEmitir: string[]
}

export type Vista = VistaCuenta | VistaCambio | VistaAlta

export type Propuesta = { origen: string; motivo: string; herramienta?: string; vista?: Vista }

export type TurnoInicial = { pregunta: string; respuesta: string; pasos: string[] }

export type EstadoInicial = {
  id: string
  estado: string
  turnos: TurnoInicial[]
  propuesta: Propuesta | null
  error: string | null
}

type Evento =
  | { tipo: 'conversacion'; id: string }
  | { tipo: 'paso'; id: string; herramienta: string; entrada: Record<string, unknown> }
  | { tipo: 'dato'; herramienta: string; datos: any }
  | { tipo: 'texto'; texto: string }
  | ({ tipo: 'aprobacion' } & Propuesta)
  | { tipo: 'decision'; origen: string; aprobado: boolean }
  | { tipo: 'fin'; estado: string; iteraciones: number; costoUsd: number; error: string | null }
  | { tipo: 'error'; mensaje: string }

const cita = (v: unknown, max = 40) => {
  const s = String(v ?? '').trim()
  return s.length > max ? `${s.slice(0, max)}…` : s
}

// Lo que se lee en pantalla mientras el asistente consulta. Pensado para
// leerse de corrido, no como nombres de funciones.
const PASOS: Record<string, (e: Record<string, unknown>) => string> = {
  clientes: () => 'Revisando tus clientes y lo que deben',
  cuentas_cobro: () => 'Mirando las cuentas de cobro',
  pagos_recibidos: (e) => (e.mes ? `Buscando quién te pagó en ${e.mes}` : 'Buscando quién te pagó'),
  vencimientos: (e) => (e.tipo === 'dominios' ? 'Revisando qué dominios vencen' : 'Revisando qué vence pronto'),
  buscar_en_panel: (e) => `Buscando «${cita(e.consulta)}» en el panel`,
  proyectos: () => 'Revisando los proyectos',
  proyecto: (e) => `Abriendo el proyecto «${cita(e.buscar)}»`,
  finanzas: (e) => (e.mes ? `Revisando las finanzas de ${e.mes}` : 'Revisando las finanzas del mes'),
  briefings: () => 'Revisando las cotizaciones',
  mensajes: () => 'Leyendo la bandeja de mensajes',
  seguimiento: () => 'Revisando tus pendientes',
  paginas: () => 'Revisando páginas y crons',
  documentacion: (e) => `Consultando la documentación sobre «${cita(e.consulta)}»`,
  alta_cliente: () => 'Creando todo lo de la tarjeta',
  crear_cuenta_cobro: () => 'Creando la cuenta de cobro',
  actualizar_proyecto: () => 'Guardando el cambio en el proyecto',
  actualizar_hito: () => 'Guardando el cambio en el hito',
  registrar_seguimiento: () => 'Anotando en el seguimiento',
  marcar_mensaje_leido: () => 'Marcando los mensajes',
  crear_propuesta: () => 'Creando la propuesta y leyéndola con la IA de Plano',
}
const pasoDe = (h: string, e: Record<string, unknown> = {}) => (PASOS[h] ?? (() => `Consultando ${h}`))(e)

const usd = new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'USD', minimumFractionDigits: 2, maximumFractionDigits: 3 })

function el<K extends keyof HTMLElementTagNameMap>(tag: K, clase = '', texto?: string) {
  const n = document.createElement(tag)
  if (clase) n.className = clase
  if (texto !== undefined) n.textContent = texto
  return n
}

/** Solo rutas internas: "/admin/…" o "/docs…". Nada de dominios ni "//" ni javascript:. */
const rutaSegura = (href: string) => /^\/(?!\/)[\w\-./?=&#%]*$/.test(href)

/** Una línea con **negrita** y [texto](/ruta) a nodos. */
function enLinea(texto: string, destino: HTMLElement) {
  const re = /\*\*([^*]+)\*\*|\[([^\]]+)\]\(([^)\s]+)\)/g
  let ultimo = 0
  for (const m of texto.matchAll(re)) {
    if (m.index! > ultimo) destino.append(texto.slice(ultimo, m.index))
    if (m[1]) destino.append(el('strong', '', m[1]))
    else if (rutaSegura(m[3]!)) {
      const a = el('a', 'enlace', m[2]!)
      a.href = m[3]!
      destino.append(a)
    } else destino.append(m[2]!)
    ultimo = m.index! + m[0].length
  }
  if (ultimo < texto.length) destino.append(texto.slice(ultimo))
}

/** Párrafos, listas con "- " o "1.", negrita y enlaces internos. */
export function pintarTexto(texto: string, destino: HTMLElement) {
  let lista: HTMLElement | null = null
  for (const cruda of texto.split('\n')) {
    const linea = cruda.trim()
    if (!linea) {
      lista = null
      continue
    }
    const item = linea.match(/^(?:[-*•]|\d+[.)])\s+(.*)$/)
    if (item) {
      if (!lista) {
        lista = el(/^\d/.test(linea) ? 'ol' : 'ul', 'resp-lista')
        destino.append(lista)
      }
      const li = el('li')
      enLinea(item[1]!, li)
      lista.append(li)
    } else {
      lista = null
      // Un "## título" se lee como un párrafo en negrita: la caja no usa títulos.
      const p = el('p', linea.startsWith('#') ? 'resp-p resp-fuerte' : 'resp-p')
      enLinea(linea.replace(/^#+\s*/, ''), p)
      destino.append(p)
    }
  }
}

/** Los datos que pide una tarjeta: cómo leerlos y cómo señalar lo que está mal. */
type Formulario = {
  campos: HTMLElement
  casillas: HTMLElement
  leer: () => DatosTarjeta
  marcar: (errores: ErroresTarjeta) => void
  /** Avisa cuando cambia una casilla, con el nombre que toma el botón de aprobar. */
  alCambiarBoton: (hacer: (texto: string | null) => void) => void
}

type Turno = {
  raiz: HTMLElement
  pasos: HTMLOListElement
  respuesta: HTMLDivElement
  pie: HTMLDivElement
  tarjeta: HTMLDivElement | null
  formulario: Formulario | null
  pensando: HTMLElement | null
  costo: number
}

type OpcionesHilo = {
  hilo: HTMLElement
  /** Cambia el id de la conversación (para la URL y el botón "Nueva"). */
  alCambiarId: (id: string | null) => void
  /** Ocupado = no se puede mandar otra pregunta. */
  alOcupar: (ocupado: boolean) => void
  /** "Pedir cambios": enfocar la caja con un ejemplo de lo que se puede pedir. */
  pedirCambios: (ejemplo: string) => void
}

const SIN_CONEXION = 'Se perdió la conexión. Si alcanzó a responder, lo verás al abrir la conversación en Recientes.'

const SELLOS = {
  aprobada: 'Aprobada',
  descartada: 'Descartada',
  cambios: 'Pediste cambios',
  fallida: 'Aprobada, pero no se pudo completar',
  cerrada: 'Ya se había decidido',
}

export function crearHilo({ hilo, alCambiarId, alOcupar, pedirCambios }: OpcionesHilo) {
  let id: string | null = null
  let ocupado = false
  let actual: Turno | null = null
  let pendiente: Turno | null = null
  /** La herramienta que se ejecuta si Mike aprueba: el paso que se pinta al hacer clic. */
  let herramientaPendiente = 'crear_cuenta_cobro'
  // Lo que Mike lleva escrito en las tarjetas, por etiqueta del campo, para no
  // pedírselo de nuevo si pide cambios o si algo falla. Vive solo en esta
  // pestaña: son los datos personales de un cliente, y al recargar no debe
  // quedar rastro.
  let escrito: DatosTarjeta = {}
  /** Sus mensajes, por si ya pegó ahí el correo o el NIT (ver campos.ts). */
  let mensajes: string[] = []
  /** De quién son los dos de arriba. */
  let duenio: VistaAlta['cliente'] | null = null
  let serie = 0

  const ocupar = (v: boolean) => {
    ocupado = v
    alOcupar(v)
    hilo.setAttribute('aria-busy', String(v))
  }

  function nuevoTurno(pregunta: string): Turno {
    hilo.hidden = false
    const raiz = el('article', 'turno entra')
    const q = el('div', 'turno-pregunta')
    q.append(el('span', 'turno-quien', 'Tú'), el('p', '', pregunta))
    const cuerpo = el('div', 'turno-cuerpo')
    const pasos = el('ol', 'turno-pasos')
    const respuesta = el('div', 'turno-respuesta')
    const pie = el('div', 'turno-pie')
    cuerpo.append(pasos, respuesta)
    raiz.append(q, cuerpo, pie)
    hilo.append(raiz)
    return { raiz, pasos, respuesta, pie, tarjeta: null, formulario: null, pensando: null, costo: 0 }
  }

  function pensando(t: Turno, si: boolean, texto = 'Pensando') {
    t.pensando?.remove()
    t.pensando = null
    if (!si) return
    const p = el('div', 'pensando')
    const ondas = el('span', 'ondas')
    ondas.append(el('i'), el('i'), el('i'))
    p.append(ondas, el('span', '', texto))
    t.raiz.querySelector('.turno-cuerpo')!.append(p)
    t.pensando = p
  }

  function paso(t: Turno, h: string, entrada: Record<string, unknown> = {}, hecho = false) {
    t.pasos.querySelectorAll('.paso.activo').forEach((n) => n.classList.remove('activo'))
    const li = el('li', `paso entra${hecho ? '' : ' activo'}`)
    li.append(el('span', 'paso-punto'), el('span', '', pasoDe(h, entrada)))
    t.pasos.append(li)
  }

  function avisar(t: Turno, mensaje: string, accion?: { texto: string; hacer: () => void }) {
    const caja = el('div', 'turno-aviso entra')
    caja.append(el('p', '', mensaje))
    if (accion) {
      const b = el('button', 'boton-sec', accion.texto)
      b.type = 'button'
      b.addEventListener('click', accion.hacer)
      caja.append(b)
    }
    t.respuesta.append(caja)
  }

  function tarjetaCuenta(v: VistaCuenta): HTMLElement {
    const c = el('div', 'tarjeta-cuenta')
    const cab = el('div', 'tc-cab')
    const tit = el('div')
    tit.append(el('span', 'tc-rotulo', 'Cuenta de cobro · borrador'), el('h4', 'tc-cliente', v.cliente.nombre))
    if (v.proyecto) tit.append(el('span', 'tc-proyecto', v.proyecto.titulo))
    const total = el('div', 'tc-total')
    total.append(el('span', 'tc-rotulo', 'Total'), el('strong', '', v.subtotal.texto))
    cab.append(tit, total)
    c.append(cab, el('p', 'tc-concepto', v.concepto))

    const tabla = el('table', 'tc-lineas')
    const thead = el('thead')
    const trh = el('tr')
    for (const h of ['Concepto', 'Cant.', 'Valor', 'Total']) trh.append(el('th', '', h))
    thead.append(trh)
    const tbody = el('tbody')
    for (const l of v.lineas) {
      const tr = el('tr')
      tr.append(el('td', '', l.descripcion), el('td', 'num', String(l.cantidad)), el('td', 'num', l.valorUnitario), el('td', 'num', l.total))
      tbody.append(tr)
    }
    tabla.append(thead, tbody)
    c.append(tabla)

    const resumen = el('dl', 'tc-resumen')
    const fila = (dt: string, dd: string, clase = '') => {
      const d = el('div', clase)
      d.append(el('dt', '', dt), el('dd', '', dd))
      resumen.append(d)
    }
    fila('Subtotal', v.subtotal.texto)
    for (const r of v.retenciones) fila(r.nombre, r.aplicada ? `- ${r.valor.texto}` : `no aplica (${r.motivo ?? 'sin base'})`, 'tc-ret')
    fila('Neto que recibes', v.neto.texto, 'tc-neto')
    c.append(resumen)

    const datos = [v.vence ? `Vence el ${v.vence}` : 'Sin fecha de vencimiento', v.ciudad ? `Expedida en ${v.ciudad}` : null].filter(Boolean)
    c.append(el('p', 'tc-datos', datos.join(' · ')))

    if (v.faltantesParaEmitir.length) {
      const f = el('div', 'tc-faltan')
      f.append(el('span', 'tc-rotulo', 'Para poder emitirla falta'))
      const ul = el('ul')
      for (const x of v.faltantesParaEmitir) ul.append(el('li', '', x))
      f.append(ul)
      c.append(f)
    }
    return c
  }

  /** Antes y después, campo por campo. Lo que sale del panel va arriba y en grande. */
  function tarjetaCambio(v: VistaCambio): HTMLElement {
    const c = el('div', 'tarjeta-cambio')
    const cab = el('div', 'tm-cab')
    cab.append(el('span', 'tc-rotulo', v.rotulo), el('h4', 'tm-titulo', v.titulo))
    if (v.contexto) cab.append(el('span', 'tc-proyecto', v.contexto))
    c.append(cab)

    if (v.avisos.length) {
      const a = el('div', 'tm-avisos')
      a.setAttribute('role', 'note')
      for (const x of v.avisos) a.append(el('p', '', x))
      c.append(a)
    }

    const lista = el('dl', 'tm-cambios')
    for (const x of v.cambios) {
      const fila = el('div', 'tm-fila')
      const valores = el('dd', 'tm-valores')
      if (x.antes !== null) {
        valores.append(el('s', 'tm-antes', x.antes))
        const flecha = el('span', 'tm-flecha', '→')
        flecha.setAttribute('aria-label', 'pasa a')
        valores.append(flecha)
      }
      valores.append(el('span', x.despues === null ? 'tm-despues tm-vacio' : 'tm-despues', x.despues ?? 'vacío'))
      fila.append(el('dt', '', x.campo), valores)
      lista.append(fila)
    }
    c.append(lista)
    return c
  }

  /** Los campos que declara una tarjeta (campos.ts). Las casillas van aparte, junto a los botones. */
  function crearFormulario(campos: CampoTarjeta[]): Formulario {
    const tomado = tomarDelChat(mensajes)
    const caja = el('div', 'ta-campos')
    const casillas = el('div', 'ta-casillas')
    const entradas: { campo: CampoTarjeta; input: HTMLInputElement; explicar: (error?: string) => void }[] = []
    let avisarBoton: (texto: string | null) => void = () => {}
    const n = ++serie

    for (const campo of campos) {
      const input = el('input')
      input.id = `tarjeta-${n}-${campo.id}`
      const nota = el('p', 'ta-nota')
      nota.id = `${input.id}-nota`
      const etiqueta = el('label', 'ta-etiqueta', campo.etiqueta)
      etiqueta.htmlFor = input.id

      if (campo.tipo === 'casilla') {
        input.type = 'checkbox'
        input.checked = typeof escrito[campo.etiqueta] === 'boolean' ? escrito[campo.etiqueta] === true : campo.marcada === true
        const linea = el('div', 'ta-casilla')
        linea.append(input, etiqueta)
        casillas.append(linea)
      } else {
        input.className = 'ta-input'
        input.autocomplete = 'off'
        input.spellcheck = false
        if (campo.tipo === 'correo') input.inputMode = 'email'
        if (campo.tipo === 'telefono') input.inputMode = 'tel'
        if (campo.tipo !== 'texto') input.autocapitalize = 'off'
        const celda = el('div')
        celda.append(input, nota)
        const fila = el('div', 'ta-fila')
        fila.append(etiqueta, celda)
        caja.append(fila)
      }

      let delChat = false
      if (campo.tipo !== 'casilla') {
        const previo = escrito[campo.etiqueta]
        delChat = previo === undefined && tomado[campo.tipo] !== undefined
        input.value = typeof previo === 'string' ? previo : (tomado[campo.tipo] ?? '')
      }
      // Una sola línea bajo el campo: el error, de dónde salió el dato, o para qué sirve.
      const explicar = (error?: string) => {
        const texto = error ?? (delChat ? 'Tomado de lo que escribiste en el chat' : (campo.ayuda ?? ''))
        nota.textContent = texto
        nota.className = `ta-nota${error ? ' mal' : delChat ? ' del-chat' : ''}`
        if (error) input.setAttribute('aria-invalid', 'true')
        else input.removeAttribute('aria-invalid')
        if (texto) input.setAttribute('aria-describedby', nota.id)
        else input.removeAttribute('aria-describedby')
      }
      explicar()
      input.addEventListener('input', () => {
        escrito[campo.etiqueta] = campo.tipo === 'casilla' ? input.checked : input.value
        delChat = false
        explicar()
        if (campo.boton) avisarBoton(input.checked ? campo.boton : null)
      })
      entradas.push({ campo, input, explicar })
    }

    return {
      campos: caja,
      casillas,
      leer: () => Object.fromEntries(entradas.map(({ campo, input }) => [campo.id, campo.tipo === 'casilla' ? input.checked : input.value])),
      marcar(errores) {
        for (const { campo, explicar } of entradas) explicar(errores[campo.id])
        entradas.find(({ campo }) => errores[campo.id])?.input.focus()
      },
      alCambiarBoton(hacer) {
        avisarBoton = hacer
        hacer(entradas.find(({ campo, input }) => campo.boton && input.checked)?.campo.boton ?? null)
      },
    }
  }

  /** Alta de un cliente: todo lo que se va a crear y los datos que solo escribe Mike. */
  function tarjetaAlta(v: VistaAlta, formulario: Formulario | null): HTMLElement {
    const c = el('div', 'tarjeta-alta')
    const cab = el('div', 'tc-cab')
    const tit = el('div')
    tit.append(el('span', 'tc-rotulo', v.rotulo), el('h4', 'tc-cliente', v.cliente.nombre))
    if (v.cliente.contacto) tit.append(el('span', 'tc-proyecto', `con ${v.cliente.contacto}`))
    cab.append(tit)
    if (v.total) {
      const total = el('div', 'tc-total')
      total.append(el('span', 'tc-rotulo', 'Total'), el('strong', '', v.total))
      cab.append(total)
    }
    c.append(cab)

    if (v.parecidos.length || v.avisos.length) {
      const a = el('div', 'tm-avisos')
      a.setAttribute('role', 'note')
      if (v.parecidos.length) {
        const p = el('p', '', v.parecidos.length === 1 ? 'Ya hay un cliente con un nombre parecido: ' : 'Ya hay clientes con un nombre parecido: ')
        v.parecidos.forEach((x, i) => {
          const enlace = el('a', 'enlace', x.nombre)
          enlace.href = x.enlace
          // En otra pestaña: aquí se perdería lo que ya escribió en la tarjeta.
          enlace.target = '_blank'
          enlace.rel = 'noopener'
          p.append(i ? ', ' : '', enlace)
        })
        p.append('. Si es el mismo, dímelo y creo solo el proyecto.')
        a.append(p)
      }
      for (const x of v.avisos) a.append(el('p', '', x))
      c.append(a)
    }

    if (formulario && v.campos.length) {
      c.append(formulario.campos, el('p', 'ta-privado', 'Lo que escribas aquí va directo a su ficha, sin pasar por la IA.'))
    }

    const detalle = el('div', 'ta-detalle')
    const fila = (etiqueta: string, ...contenido: HTMLElement[]) => {
      const f = el('div', 'ta-fila')
      const celda = el('div')
      celda.append(...contenido)
      f.append(el('span', 'ta-etiqueta', etiqueta), celda)
      detalle.append(f)
    }
    const lineas = <T,>(datos: T[], pintar: (dato: T) => HTMLElement[]) => {
      const ul = el('ul', 'ta-lineas')
      for (const x of datos) {
        const li = el('li')
        li.append(...pintar(x))
        ul.append(li)
      }
      return ul
    }

    const proyecto = [el('p', 'ta-fuerte', v.proyecto.titulo)]
    if (v.proyecto.descripcion) proyecto.push(el('p', '', v.proyecto.descripcion))
    proyecto.push(el('p', 'ta-meta', ['activo', 'no sale en el portafolio', v.proyecto.fechas].filter(Boolean).join(' · ')))
    fila('Proyecto', ...proyecto)

    if (v.hitos.length) {
      fila(
        'Hitos',
        lineas(v.hitos, (h) => {
          const nombre = el('span', 'ta-nombre', h.titulo)
          if (h.descripcion) nombre.append(el('small', '', h.descripcion))
          return [nombre, el('span', 'ta-dato', h.fecha ?? 'sin fecha')]
        }),
        el('p', 'ta-meta', 'El cliente los ve en su portal')
      )
    }
    if (v.pagos.length) {
      const pagos = [
        lineas(v.pagos, (p) => {
          const nombre = el('span', 'ta-nombre', p.concepto)
          const extra = [p.pct === null ? null : `${String(p.pct).replace('.', ',')} %`, p.vence ? `vence el ${p.vence}` : null].filter(Boolean)
          if (extra.length) nombre.append(el('small', '', extra.join(' · ')))
          const estado = el('span', 'ta-estado', p.estado)
          estado.dataset.estado = p.estado
          return [nombre, el('span', 'ta-valor', p.valor), estado]
        }),
      ]
      fila('Cuentas', ...pagos, ...(v.reglaPagos ? [el('p', 'ta-meta', v.reglaPagos)] : []))
    }
    c.append(detalle)

    if (v.faltantesParaEmitir.length) {
      const f = el('div', 'tc-faltan')
      f.append(el('span', 'tc-rotulo', 'Para poder emitirlas'))
      const ul = el('ul')
      for (const x of v.faltantesParaEmitir) ul.append(el('li', '', x))
      f.append(ul)
      c.append(f)
    }
    if (formulario?.casillas.childElementCount) c.append(formulario.casillas)
    return c
  }

  function cuerpoDe(p: Propuesta, formulario: Formulario | null): HTMLElement {
    const v = p.vista
    if (v?.tipo === 'cuenta_cobro') return tarjetaCuenta(v)
    if (v?.tipo === 'cambio') return tarjetaCambio(v)
    if (v?.tipo === 'alta') return tarjetaAlta(v, formulario)
    return el('p', 'resp-p', `${p.origen}: ${p.motivo}`)
  }

  function tarjeta(t: Turno, p: Propuesta, conBotones: boolean) {
    t.tarjeta?.remove()
    const v = p.vista
    const propia = v?.tipo === 'cambio' || v?.tipo === 'alta' ? v : null
    if (conBotones && v?.tipo === 'alta') datosPara(v.cliente)
    t.formulario = conBotones && v?.tipo === 'alta' && v.campos.length ? crearFormulario(v.campos) : null
    const caja = el('div', 'turno-tarjeta entra')
    caja.append(cuerpoDe(p, t.formulario))
    const pie = el('div', 'tarjeta-pie')
    if (conBotones) {
      const error = el('p', 'tarjeta-error')
      error.setAttribute('role', 'alert')
      pie.append(error, el('span', 'tarjeta-nota', propia?.nota ?? 'Queda en borrador. Emitirla y enviarla sigue siendo tuyo.'))
      const acciones = el('div', 'tarjeta-acciones')
      const cambios = el('button', 'boton-sec', 'Pedir cambios')
      cambios.type = 'button'
      cambios.addEventListener('click', () =>
        pedirCambios(v?.tipo === 'alta' ? '"el anticipo es del 40 %" o "agrega un hito de diseño"' : '"que venza el 30" o "agrega la retención de honorarios"')
      )
      const no = el('button', 'boton-sec', 'Descartar')
      no.type = 'button'
      no.addEventListener('click', () => decidir(false))
      const textoSi = propia?.boton ?? 'Aprobar y crear'
      const si = el('button', 'boton-pri', textoSi)
      si.type = 'button'
      si.addEventListener('click', () => decidir(true))
      t.formulario?.alCambiarBoton((texto) => (si.textContent = texto ?? textoSi))
      acciones.append(cambios, no, si)
      pie.append(acciones)
    }
    caja.append(pie)
    t.respuesta.append(caja)
    t.tarjeta = caja
  }

  function bloquearTarjeta(t: Turno, si: boolean) {
    t.tarjeta?.querySelectorAll<HTMLInputElement | HTMLButtonElement>('input, button').forEach((n) => (n.disabled = si))
  }

  function cerrarTarjeta(t: Turno | null, estado: keyof typeof SELLOS) {
    if (!t?.tarjeta) return
    bloquearTarjeta(t, true)
    t.tarjeta.classList.remove(...Object.keys(SELLOS).map((k) => `estado-${k}`))
    t.tarjeta.classList.add(`estado-${estado}`)
    t.tarjeta.querySelector('.tarjeta-pie')!.replaceChildren(el('span', 'tarjeta-sello', SELLOS[estado]))
  }

  function pie(t: Turno, estado: string, costo: number) {
    t.costo += costo
    t.pie.replaceChildren()
    if (estado === 'esperando_aprobacion') t.pie.append(el('span', 'pie-espera', 'Esperando tu decisión'))
    if (t.costo > 0) t.pie.append(el('span', '', usd.format(t.costo)))
  }

  /** Lee la transmisión y la reparte en el turno. */
  async function leer(resp: Response, t: Turno) {
    const reader = resp.body!.getReader()
    const dec = new TextDecoder()
    let buf = ''
    let textoVisto = false
    let hecho = false
    while (true) {
      const { value, done } = await reader.read()
      if (done) break
      buf += dec.decode(value, { stream: true })
      let corte: number
      while ((corte = buf.indexOf('\n\n')) >= 0) {
        const bloque = buf.slice(0, corte)
        buf = buf.slice(corte + 2)
        const linea = bloque.split('\n').find((l) => l.startsWith('data: '))
        if (!linea) continue
        let ev: Evento
        try {
          ev = JSON.parse(linea.slice(6))
        } catch {
          continue
        }
        switch (ev.tipo) {
          case 'conversacion':
            id = ev.id
            alCambiarId(id)
            break
          case 'paso':
            paso(t, ev.herramienta, ev.entrada)
            pensando(t, true, 'Leyendo lo que encontró')
            break
          case 'dato':
            t.pasos.querySelectorAll('.paso.activo').forEach((n) => n.classList.remove('activo'))
            if (ev.datos?.creada || ev.datos?.hecho) {
              hecho = true
              // El cliente ya quedó creado: sus datos no son los del siguiente.
              if (t.formulario) olvidar()
              const enlace = String(ev.datos.enlace ?? '')
              const texto = ev.datos.creada ? `${ev.datos.numero} creada en borrador` : String(ev.datos.resumen ?? 'Listo')
              const ok = el('div', 'turno-hecho entra')
              if (rutaSegura(enlace)) {
                const a = el('a', 'enlace', `${texto} →`)
                a.href = enlace
                ok.append(a)
              } else ok.append(el('span', '', texto))
              t.respuesta.append(ok)
            }
            pensando(t, true)
            break
          case 'texto': {
            const bloque = el('div', `resp-bloque entra${textoVisto ? ' resp-siguiente' : ''}`)
            pintarTexto(ev.texto, bloque)
            t.respuesta.append(bloque)
            textoVisto = true
            pensando(t, true)
            break
          }
          case 'aprobacion':
            pensando(t, false)
            tarjeta(t, ev, true)
            pendiente = t
            if (ev.herramienta) herramientaPendiente = ev.herramienta
            break
          case 'decision':
            // Aprobar no garantiza que se haya creado: sin resultado, falló.
            if (ev.aprobado && !hecho) cerrarTarjeta(t, 'fallida')
            break
          case 'fin':
            pensando(t, false)
            t.pasos.querySelectorAll('.paso.activo').forEach((n) => n.classList.remove('activo'))
            if (ev.estado === 'fallida' && ev.error) avisar(t, ev.error)
            pie(t, ev.estado, ev.costoUsd)
            break
          case 'error':
            pensando(t, false)
            avisar(t, ev.mensaje)
            break
        }
      }
    }
  }

  async function enviar(url: string, cuerpo: unknown, t: Turno, reintentar?: () => void) {
    ocupar(true)
    pensando(t, true)
    try {
      const resp = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(cuerpo) })
      if (!resp.ok || !resp.body) {
        const d = await resp.json().catch(() => ({}))
        pensando(t, false)
        avisar(
          t,
          d.error ?? `No se pudo (${resp.status}).`,
          d.nueva && reintentar ? { texto: 'Empezar una conversación nueva', hacer: reintentar } : undefined
        )
        return
      }
      await leer(resp, t)
    } catch {
      pensando(t, false)
      avisar(t, SIN_CONEXION)
    } finally {
      pensando(t, false)
      ocupar(false)
    }
  }

  function olvidar() {
    escrito = {}
    mensajes = []
    duenio = null
  }

  /**
   * Corregir el nombre no borra lo escrito, pero si la tarjeta es de otro
   * cliente empieza en blanco: el NIT o el correo del anterior terminarían en
   * su ficha. De los mensajes solo queda el que pidió esta tarjeta.
   */
  function datosPara(c: VistaAlta['cliente']) {
    const ficha = duenio && { nombre: duenio.contacto ?? duenio.nombre, empresa: duenio.nombre }
    if (ficha && !clienteParecido({ empresa: c.nombre, contacto: c.contacto }, ficha)) {
      escrito = {}
      mensajes = mensajes.slice(-1)
    }
    duenio = c
  }

  /**
   * La tarjeta no se da por decidida hasta que el servidor responde: con un
   * correo mal escrito la propuesta sigue en pie, y cerrarla antes obligaría a
   * pedirla de nuevo.
   */
  async function decidir(aprobado: boolean) {
    if (ocupado || !id || !pendiente?.tarjeta) return
    const t = pendiente
    const error = t.tarjeta!.querySelector('.tarjeta-error')!
    const datos = aprobado ? t.formulario?.leer() : undefined
    const reabrir = (mensaje: string) => {
      pensando(t, false)
      bloquearTarjeta(t, false)
      error.textContent = mensaje
    }
    error.textContent = ''
    bloquearTarjeta(t, true)
    ocupar(true)
    pensando(t, true, aprobado ? 'Enviando tu aprobación' : 'Descartando')
    let respondio = false
    try {
      const resp = await fetch('/api/admin/asistente/decision', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, aprobado, datos }),
      })
      if (!resp.ok || !resp.body) {
        const d = await resp.json().catch(() => ({}))
        if (resp.status === 409) {
          pendiente = null
          pensando(t, false)
          cerrarTarjeta(t, 'cerrada')
          avisar(t, d.error ?? 'Esa propuesta ya se decidió.')
          return
        }
        reabrir(d.error ?? `No se pudo (${resp.status}). Inténtalo de nuevo.`)
        if (d.campos) t.formulario?.marcar(d.campos)
        return
      }
      respondio = true
      pendiente = null
      cerrarTarjeta(t, aprobado ? 'aprobada' : 'descartada')
      if (aprobado) paso(t, herramientaPendiente)
      pensando(t, true)
      await leer(resp, t)
    } catch {
      if (respondio) avisar(t, SIN_CONEXION)
      else reabrir('No se pudo enviar: revisa la conexión e inténtalo de nuevo.')
    } finally {
      pensando(t, false)
      ocupar(false)
    }
  }

  return {
    get ocupado() {
      return ocupado
    },
    async preguntar(pregunta: string) {
      if (ocupado) return
      // Con una propuesta en pantalla, lo que se escriba es "cambia esto".
      if (pendiente) cerrarTarjeta(pendiente, 'cambios')
      pendiente = null
      mensajes.push(pregunta)
      const t = nuevoTurno(pregunta)
      actual = t
      t.raiz.scrollIntoView({ block: 'start', behavior: 'smooth' })
      const reintentar = () => {
        this.nueva()
        void this.preguntar(pregunta)
      }
      await enviar('/api/admin/asistente', { pregunta, id }, t, reintentar)
    },
    /** Pinta una conversación guardada (al abrirla desde Recientes). */
    cargar(e: EstadoInicial) {
      id = e.id
      alCambiarId(id)
      // Lo que pegó en el chat solo se aprovecha si no puede ser de otro cliente:
      // sin altas en el hilo, o con una sola y todavía por decidir.
      const altas = e.turnos.filter((x) => x.pasos.includes('alta_cliente')).length
      const porDecidir = e.estado === 'esperando_aprobacion' && e.propuesta?.vista?.tipo === 'alta'
      if (altas === 0 || (altas === 1 && porDecidir)) mensajes = e.turnos.map((x) => x.pregunta)
      for (const turno of e.turnos) {
        const t = nuevoTurno(turno.pregunta)
        t.raiz.classList.remove('entra')
        for (const h of turno.pasos) paso(t, h, {}, true)
        if (turno.respuesta) {
          const b = el('div', 'resp-bloque')
          pintarTexto(turno.respuesta, b)
          t.respuesta.append(b)
        }
        actual = t
      }
      if (actual && e.propuesta) {
        tarjeta(actual, e.propuesta, e.estado === 'esperando_aprobacion')
        pendiente = e.estado === 'esperando_aprobacion' ? actual : null
        if (e.propuesta.herramienta) herramientaPendiente = e.propuesta.herramienta
        pie(actual, e.estado, 0)
      }
      if (actual && e.estado === 'fallida' && e.error) avisar(actual, `${e.error} Para seguir, empieza una conversación nueva.`)
    },
    nueva() {
      id = null
      pendiente = null
      actual = null
      olvidar()
      hilo.replaceChildren()
      hilo.hidden = true
      alCambiarId(null)
    },
  }
}
