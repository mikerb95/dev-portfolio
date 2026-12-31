// Las fichas: al pasar el cursor, enfocar con el teclado o tocar cualquier cosa
// de la página, dicen qué es, qué significa con el dato de ese momento y qué se
// puede hacer. Una sola abierta a la vez.
//
// Se comportan igual que las de la ayuda guiada (mismos tiempos y la misma
// geometría) para que en el panel haya un solo gesto que aprender.

import { CLASE_CARRIL, escenaDe, EXPLICA, EXPLICA_ESCALA, EXPLICA_ESTADO, NOMBRE_COBERTURA, PULSO, QUE_ES, queHacer, VIGILADO, type Explicacion } from '../../../data/vencimientos'
import { ANGOSTO, enPaso, type Caja } from '../../ayuda/geometria'
import { diaDeFecha, diaDeInstante } from '../../fecha-co'
import type { Celda, FilaCobertura, Pulso, SinFecha, Vigilado } from '../armar'
import { botonesDe, type Boton } from '../botones'
import { ICONO, ICONO_TIPO } from '../iconos'
import { lugarFicha } from '../lugar-ficha'
import { estadoDe, porAtender, SEVERIDAD, umbralDe } from '../reglas'
import { consecuencia, diaDeSemana, fechaDe, fechaDeDia, haceCuanto, NOMBRE_ESTADO, NOMBRE_TIPO, plural, situacion } from '../textos'
import type { Carril, Estado, Marcas, Vencimiento } from '../tipos'
import { nodo, reducido, trazo } from './dom'
import type { DatosEscena, NombreEscena } from './escenas'
import type { Horizonte } from './horizonte'

export type Contexto = {
  ahora: number
  vs: Vencimiento[]
  marcas: Marcas
  carriles: (Carril & { pulso: Pulso })[]
  cobertura: FilaCobertura[]
  sinFecha: SinFecha[]
  canales: { celular: boolean; correo: boolean }
  revision: number | null
  /** La demo pública no puede escribir: sus fichas no ofrecen botones que fallarían. */
  soloLectura: boolean
}

type Contenido = {
  rotulo: string
  estado?: Estado
  /** Texto del distintivo cuando no es uno de los cuatro estados. */
  distintivo?: { texto: string; tono: string }
  titulo: string
  que: string
  aqui?: string
  pasos?: { texto: string; nota: string; hecho: boolean }[]
  lista?: { v: Vencimiento; texto: string; estado: Estado }[]
  hacer?: string
  escena: NombreEscena
  datos?: DatosEscena
  botones?: Boton[]
}

const ABRIR_MS = 130
const CERRAR_MS = 200

const recorta = (t: string, n: number) => (t.length > n ? `${t.slice(0, n - 1)}…` : t)

export function montarFichas(raiz: HTMLElement, c: Contexto, horizonte: Horizonte | null): { cerrar: () => void } {
  const { ahora } = c
  const hoy = diaDeInstante(ahora)
  const porClave = new Map(c.vs.map((v) => [v.clave, v]))

  // ── Qué dice cada una ────────────────────────────────────────────────────
  const deTexto = (e: Explicacion, mas: Partial<Contenido> = {}): Contenido => ({ rotulo: e.rotulo, titulo: e.titulo, que: e.que, hacer: e.hacer, escena: e.escena, datos: e.datos, ...mas })

  /** Cuándo avisa y cuáles avisos ya salieron, según lo que quedó guardado. */
  function avisosDe(v: Vencimiento, dia: number): Contenido['pasos'] {
    const u = umbralDe(v)
    if (!u.avisa || !v.marca || v.vence == null) return undefined
    const vence = diaDeFecha(v.vence)
    const previa = c.marcas[v.marca]
    const niveles: { e: Estado; dia: number; nota: string }[] = [
      { e: 'soon', dia: vence - u.pronto, nota: plural(u.pronto, 'día') },
      { e: 'critical', dia: vence - u.critico, nota: plural(u.critico, 'día') },
      { e: 'overdue', dia: vence + 1, nota: 'vencido' },
    ]
    return niveles
      .filter((n) => SEVERIDAD[n.e] >= SEVERIDAD[u.avisa!])
      .map((n) => ({ texto: fechaDeDia(n.dia, hoy), nota: n.nota, hecho: (!!previa && SEVERIDAD[previa] >= SEVERIDAD[n.e]) || n.dia < hoy + dia }))
  }

  function vencimiento(clave: string): Contenido | null {
    const s = horizonte?.de(clave)
    const v = s?.v ?? porClave.get(clave)
    if (!v) return null
    const dia = s?.dia ?? 0
    const vence = s?.vence ?? (v.vence == null ? null : diaDeFecha(v.vence))
    const dias = s ? s.dias : vence == null ? null : vence - hoy
    const estado = s?.estado ?? estadoDe(v, ahora) ?? 'ok'
    const cuandoSeMira = ahora + dia * 86_400_000
    const vista = vence == null ? v : { ...v, vence: vence * 86_400_000 }
    const f = vence == null ? null : fechaDeDia(vence, hoy)
    const frase = situacion(vista, dias, cuandoSeMira)
    const larga = vence != null && v.tipo !== 'cobro' ? `, el ${diaDeSemana(vence)} ${f}` : ''
    const van = v.desde ? hoy + dia - diaDeFecha(v.desde) : null
    return {
      rotulo: NOMBRE_TIPO[v.tipo].uno,
      estado,
      titulo: v.nombre,
      que: QUE_ES[v.tipo],
      aqui: `${dia > 0 ? `El ${fechaDeDia(hoy + dia, hoy)}, en la simulación: ${frase}` : frase.charAt(0).toUpperCase() + frase.slice(1)}${larga}. ${consecuencia(vista, estado, dias, cuandoSeMira)}`,
      pasos: avisosDe(vista, dia),
      hacer: queHacer(v, estado, f),
      escena: escenaDe(v),
      datos: {
        tipo: v.tipo, estado, auto: v.auto, salud: v.salud ?? 'bien',
        textos: {
          nombre: recorta(v.nombre, 15),
          fecha: v.tipo === 'certificado' && f ? `hasta el ${f}` : (f ?? ''),
          dia: f?.split(' ')[0] ?? '', mes: f?.split(' ')[1] ?? '',
          detalle: v.detalle ? recorta(v.detalle, 13) : '',
          dato: v.salud === 'caido' ? 'sin respuesta' : (v.detalle ?? ''),
          van: van != null ? (dias != null && dias >= 0 ? `faltan ${plural(dias, 'día')}` : plural(van, 'día')) : '',
        },
      },
      botones: botonesDe(v, estado, c.soloLectura),
    }
  }

  function carril(clave: string): Contenido | null {
    const k = c.carriles.find((x) => x.clave === clave)
    if (!k) return null
    const suyos = c.vs.filter((v) => v.carril === clave)
    const primeros = [...porAtender(suyos, ahora).map((x) => x.v), ...suyos.filter((v) => (estadoDe(v, ahora) ?? 'ok') === 'ok').sort((a, b) => (a.vence ?? 0) - (b.vence ?? 0))]
    const lista = [...new Set(primeros)].slice(0, 4).map((v) => {
      const s = horizonte?.de(v.clave)
      return { v, texto: situacion(v, s ? s.dias : null, ahora), estado: s?.estado ?? 'ok' }
    })
    const clase = CLASE_CARRIL[k.clase]
    return {
      rotulo: clase.rotulo,
      titulo: k.titulo,
      que: clase.que,
      aqui: k.pulso ? PULSO[k.pulso] : undefined,
      lista,
      escena: k.pulso ? 'sitio' : k.clase === 'cobros' ? 'cobro' : 'renueva',
      datos: { salud: k.pulso, estado: lista[0]?.estado, tipo: lista[0]?.v.tipo, textos: { dato: k.pulso === 'caido' ? 'sin respuesta' : '' } },
      botones: k.proyectoId ? [{ texto: 'Abrir el proyecto', href: `/admin/projects/${k.proyectoId}` }] : [],
    }
  }

  function celda(id: string): Contenido | null {
    const [clave, que] = [id.slice(0, id.lastIndexOf('|')), id.slice(id.lastIndexOf('|') + 1) as Vigilado]
    const fila = c.cobertura.find((x) => x.carril.clave === clave)
    const k: Celda | undefined = fila?.celdas[que]
    if (!fila || !k) return null
    const w = VIGILADO[que]
    const botones: Boton[] = []
    if (k.arreglo && !(c.soloLectura && k.arreglo.hacer)) botones.push(k.arreglo.href ? { texto: k.arreglo.texto, href: k.arreglo.href } : { texto: k.arreglo.texto, accion: k.arreglo.hacer, id: k.arreglo.id != null ? `servicio:${k.arreglo.id}` : `carril:${clave}`, icono: k.arreglo.hacer === 'consultar' ? ICONO.comprobar : k.arreglo.hacer === 'fecha' ? ICONO.fecha : ICONO.mas })
    return {
      rotulo: w.nombre,
      distintivo: { texto: NOMBRE_COBERTURA[k.estado], tono: k.estado },
      titulo: fila.carril.titulo,
      que: w.que,
      aqui: k.motivo,
      escena: 'faro',
      datos: { tipo: w.tipo, cobertura: k.estado, textos: { pie: NOMBRE_COBERTURA[k.estado].toLowerCase() } },
      botones,
    }
  }

  function contenido(clase: string, id: string): Contenido | null {
    switch (clase) {
      case 'vencimiento': return vencimiento(id)
      case 'carril': return carril(id)
      case 'celda': return celda(id)
      case 'estado': {
        const vivos = c.vs.filter((v) => (horizonte?.de(v.clave)?.estado ?? estadoDe(v, ahora)) === id)
        const tipos = [...new Set(vivos.map((v) => v.tipo))].map((t) => { const n = vivos.filter((v) => v.tipo === t).length; return `${n} ${NOMBRE_TIPO[t][n === 1 ? 'uno' : 'varios'].toLowerCase()}` })
        return deTexto(EXPLICA_ESTADO[id as Estado], { estado: id as Estado, aqui: vivos.length ? `Ahora mismo: ${tipos.join(', ')}.` : 'Ahora mismo no hay ninguno.' })
      }
      case 'escala': return EXPLICA_ESCALA[id] ? deTexto(EXPLICA_ESCALA[id]) : null
      case 'registro': {
        const v = porClave.get(id)
        if (!v) return null
        const f = v.vence != null ? fechaDe(v.vence, ahora) : ''
        return {
          rotulo: 'Dominio', titulo: 'La fecha según el registro', que: 'El registro es la lista oficial de los dominios: dice hasta cuándo está pagado de verdad, no lo que se anotó aquí.',
          aqui: v.comprobada
            ? `Confirmada ${haceCuanto(v.comprobada, ahora)}.${v.antes != null ? ` Aquí decía ${fechaDe(v.antes, ahora)} y se corrigió sola.` : ''}`
            : 'Todavía no se ha podido confirmar: la fecha es la que se anotó a mano.',
          escena: 'registro', datos: { textos: { nombre: recorta(v.nombre, 17), antes: v.antes != null ? `anotada: ${fechaDe(v.antes, ahora)}` : 'consultando', fecha: f } },
          botones: c.soloLectura ? [] : [{ texto: 'Preguntar ahora', accion: 'consultar', id: v.clave, icono: ICONO.comprobar }],
        }
      }
      case 'columna': {
        const w = VIGILADO[id as Vigilado]
        if (!w) return null
        const celdas = c.cobertura.map((x) => x.celdas[id as Vigilado]).filter((k) => k.estado !== 'no-aplica')
        const bien = celdas.filter((k) => k.estado === 'cubierto').length
        return { rotulo: 'Qué se vigila', titulo: w.nombre, que: w.que, aqui: celdas.length ? `${bien} de ${celdas.length} con vigilancia completa.` : 'No hay ninguno que vigilar.', escena: 'faro', datos: { tipo: w.tipo, cobertura: bien === celdas.length ? 'cubierto' : bien ? 'a-medias' : 'ciego' } }
      }
      case 'celular': return deTexto(EXPLICA.celular!, { aqui: c.canales.celular ? undefined : 'Falta la variable NTFY_TOPIC en el alojamiento: sin ella no llega ninguno.', distintivo: { texto: c.canales.celular ? 'Conectado' : 'Sin conectar', tono: c.canales.celular ? 'cubierto' : 'ciego' }, botones: c.canales.celular && !c.soloLectura ? [{ texto: 'Mandar uno de prueba', accion: 'probar', icono: ICONO.campana }] : [] })
      case 'correo': return deTexto(EXPLICA.correo!, { aqui: c.canales.correo ? undefined : 'Faltan las variables de correo en el alojamiento. El celular no depende de esto.', distintivo: { texto: c.canales.correo ? 'Conectado' : 'Sin conectar', tono: c.canales.correo ? 'cubierto' : 'pausado' } })
      case 'revision': return deTexto(EXPLICA.revision!, { aqui: c.revision ? `La última corrió ${haceCuanto(c.revision, ahora)}.` : 'No hay registro de que haya corrido en las últimas 26 horas.', distintivo: { texto: c.revision ? 'Al día' : 'Atrasada', tono: c.revision ? 'cubierto' : 'ciego' } })
      case 'falla': {
        const n = c.vs.filter((v) => v.auto).length
        return deTexto(EXPLICA.falla!, { aqui: `${n === 1 ? 'Una cosa de esta página se renueva sola' : `${n} cosas de esta página se renuevan solas`}: llevan un punto verde dando vueltas.` })
      }
      case 'tiempo': return deTexto(EXPLICA.tiempo!)
      default: return null
    }
  }

  // ── Cómo se ve ───────────────────────────────────────────────────────────
  type Abierta = { el: HTMLElement; ficha: HTMLElement; fija: boolean; apagar: () => void }
  let abierta: Abierta | null = null
  let espera = 0
  let salida = 0
  /** A quién se le está devolviendo el foco: recibirlo no es pedir otra vez la ficha. */
  let devuelto: HTMLElement | null = null
  const caja = (el: Element): Caja => { const r = el.getBoundingClientRect(); return { left: r.left, top: r.top, width: r.width, height: r.height } }

  function pintar(k: Contenido): { ficha: HTMLElement; escena: HTMLElement } {
    const ficha = nodo('div', 'vz-ficha')
    ficha.id = 'vz-ficha'
    ficha.setAttribute('popover', 'manual')
    ficha.setAttribute('role', 'dialog')
    ficha.setAttribute('aria-labelledby', 'vz-ficha-t')
    if (k.estado) ficha.dataset.estado = k.estado
    const escena = nodo('div', 'vz-ficha-escena')
    const cab = nodo('div', 'vz-ficha-cab')
    cab.append(nodo('span', 'vz-ficha-rotulo', k.rotulo))
    if (k.estado || k.distintivo) {
      const d = nodo('span', 'vz-distintivo', k.distintivo?.texto ?? NOMBRE_ESTADO[k.estado!])
      if (k.distintivo) d.dataset.tono = k.distintivo.tono
      cab.append(d)
    }
    const titulo = nodo('b', 'vz-ficha-titulo', k.titulo)
    titulo.id = 'vz-ficha-t'
    ficha.append(escena, cab, titulo, nodo('p', 'vz-ficha-que', k.que))
    if (k.aqui) ficha.append(nodo('p', 'vz-ficha-aqui', k.aqui))
    if (k.lista?.length) {
      const ul = nodo('ul', 'vz-ficha-lista')
      for (const x of k.lista) {
        const li = nodo('li')
        li.dataset.estado = x.estado
        li.append(trazo(ICONO_TIPO[x.v.tipo], 13), nodo('span', '', x.v.nombre), nodo('em', '', x.texto))
        ul.append(li)
      }
      ficha.append(ul)
    }
    if (k.pasos?.length) {
      const rotulo = nodo('p', 'vz-ficha-rotulo vz-ficha-sub', 'Avisos al celular')
      rotulo.id = 'vz-ficha-avisos'
      ficha.append(rotulo)
      const ol = nodo('ol', 'vz-ficha-pasos')
      ol.setAttribute('aria-labelledby', 'vz-ficha-avisos')
      for (const p of k.pasos) {
        const li = nodo('li')
        li.toggleAttribute('data-hecho', p.hecho)
        li.append(nodo('b', '', p.texto), nodo('span', '', p.nota))
        ol.append(li)
      }
      ficha.append(ol)
    }
    if (k.hacer) ficha.append(nodo('p', 'vz-ficha-hacer', k.hacer))
    if (k.botones?.length) {
      const pie = nodo('div', 'vz-ficha-pie')
      for (const b of k.botones) {
        const n = b.href ? nodo('a', 'vz-boton') : nodo('button', 'vz-boton')
        if (n instanceof HTMLAnchorElement) {
          n.href = b.href!
          if (/^https?:/.test(b.href!)) { n.target = '_blank'; n.rel = 'noopener noreferrer' }
        } else {
          n.type = 'button'
          n.dataset.accion = b.accion
          if (b.id) n.dataset.id = b.id
        }
        n.append(b.texto)
        if (b.icono) n.append(trazo(b.icono, 12, 2))
        pie.append(n)
      }
      ficha.append(pie)
    }
    const x = nodo('button', 'vz-ficha-x')
    x.type = 'button'
    x.dataset.cerrarFicha = ''
    x.setAttribute('aria-label', 'Cerrar')
    x.append(trazo(ICONO.mal, 13, 2))
    ficha.append(x)
    return { ficha, escena }
  }

  function colocar() {
    if (!abierta) return
    const { el, ficha } = abierta
    const a = caja(el)
    const s = lugarFicha(a, ficha.offsetHeight, innerWidth, innerHeight)
    ficha.dataset.modo = s.modo
    ficha.dataset.lado = s.lado
    Object.assign(ficha.style, { left: `${s.left}px`, top: `${s.top}px`, width: `${s.width}px` })
    // El alto depende del ancho que se acaba de fijar: se corrige una vez.
    const alto = ficha.offsetHeight
    const top = Math.abs(alto - s.height) > 1 ? lugarFicha(a, alto, innerWidth, innerHeight).top : s.top
    ficha.style.top = `${top}px`
    const alLado = s.lado === 'derecha' || s.lado === 'izquierda'
    const [centro, largo] = alLado ? [a.top + a.height / 2 - top, alto] : [a.left + a.width / 2 - s.left, s.width]
    ficha.style.setProperty('--pico', `${Math.round(Math.max(18, Math.min(largo - 18, centro)))}px`)
  }

  function abrir(el: HTMLElement, fija: boolean) {
    clearTimeout(espera)
    clearTimeout(salida)
    if (abierta?.el === el) { abierta.fija ||= fija; return }
    const clase = el.dataset.ficha ?? ''
    const k = contenido(clase, el.dataset.fichaId ?? '')
    if (!k) return
    const vecina = !!abierta
    cerrar()
    const { ficha, escena } = pintar(k)
    el.after(ficha)
    if ('showPopover' in ficha) ficha.showPopover()
    el.dataset.abierta = ''
    el.setAttribute('aria-expanded', 'true')
    el.setAttribute('aria-controls', 'vz-ficha')
    const propia: Abierta = { el, ficha, fija, apagar: () => {} }
    abierta = propia
    if (clase === 'vencimiento') horizonte?.medir(el.dataset.fichaId ?? null)
    colocar()
    // Las escenas pesan más que todo el resto junto: se piden con la primera ficha.
    void import('./escenas').then(({ montarEscena }) => { if (abierta === propia) propia.apagar = montarEscena(escena, k.escena, k.datos) }).catch(() => escena.remove())
    if (reducido()) return
    const hoja = ficha.dataset.modo === 'hoja'
    const desde = { arriba: 'translateY(6px)', abajo: 'translateY(-6px)', derecha: 'translateX(-6px)', izquierda: 'translateX(6px)' }[ficha.dataset.lado ?? 'abajo'] ?? 'none'
    ficha.animate([{ opacity: vecina ? 0.6 : 0, transform: hoja ? 'translateY(24px)' : `${desde} scale(.97)` }, { opacity: 1, transform: 'none' }], { duration: vecina ? 140 : 220, easing: 'cubic-bezier(.22,1,.36,1)' })
  }

  function cerrar(devolverFoco = false) {
    clearTimeout(espera)
    clearTimeout(salida)
    if (!abierta) return
    const { el, ficha, apagar } = abierta
    const enfocada = ficha.contains(document.activeElement)
    abierta = null
    apagar()
    ficha.remove()
    delete el.dataset.abierta
    el.setAttribute('aria-expanded', 'false')
    el.removeAttribute('aria-controls')
    if (el.dataset.ficha === 'vencimiento') horizonte?.medir(null)
    if (devolverFoco || enfocada) {
      devuelto = el
      el.focus({ preventScroll: true })
      devuelto = null
    }
  }

  const disparador = (t: EventTarget | null) => (t instanceof Element ? t.closest<HTMLElement>('[data-ficha]') : null)
  const enFicha = (t: EventTarget | null) => !!abierta && t instanceof Node && abierta.ficha.contains(t)
  /** Los que ya hacen algo al clic (filtrar, reproducir) no fijan su ficha. */
  const soloHover = (el: HTMLElement) => el.hasAttribute('data-resaltar') || el.hasAttribute('data-ficha-hover')

  raiz.addEventListener('pointerover', (e) => {
    // En pantalla táctil el dedo "pasa por encima" justo antes de tocar.
    if (e.pointerType !== 'mouse') return
    if (enFicha(e.target)) { clearTimeout(salida); clearTimeout(espera); return }
    const el = disparador(e.target)
    if (!el) return
    clearTimeout(espera)
    if (abierta?.el === el) return clearTimeout(salida)
    if (abierta?.fija) return
    espera = window.setTimeout(() => abrir(el, false), abierta ? 40 : ABRIR_MS)
  })
  document.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return
    if (!disparador(e.target)) clearTimeout(espera)
    if (!abierta || abierta.fija) return
    clearTimeout(salida)
    if (!enPaso({ x: e.clientX, y: e.clientY }, caja(abierta.el), caja(abierta.ficha))) salida = window.setTimeout(() => cerrar(), CERRAR_MS)
  }, { passive: true })
  document.addEventListener('focusin', (e) => {
    if (enFicha(e.target)) return
    const el = disparador(e.target)
    if (el && el === devuelto) return
    if (el && raiz.contains(el) && (e.target as Element).matches(':focus-visible')) abrir(el, false)
    else if (abierta && e.target !== abierta.el) cerrar()
  })
  document.addEventListener('click', (e) => {
    if (enFicha(e.target)) {
      if ((e.target as Element).closest('[data-cerrar-ficha], [data-accion]')) setTimeout(() => cerrar(), 0)
      return
    }
    const el = disparador(e.target)
    if (!el || !raiz.contains(el)) return cerrar()
    if (soloHover(el)) return
    if (abierta?.el === el && abierta.fija) cerrar()
    else abrir(el, true)
  })
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !abierta) return
    e.preventDefault()
    e.stopPropagation()
    cerrar(enFicha(document.activeElement))
  }, true)
  // Al desplazar, la ficha dejaría de apuntar a lo suyo.
  document.addEventListener('scroll', (e) => { if (abierta && !enFicha(e.target) && innerWidth >= ANGOSTO) cerrar() }, { capture: true, passive: true })
  addEventListener('resize', () => cerrar())

  return { cerrar }
}
