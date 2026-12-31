// De filas sueltas de la base a vencimientos, carriles y puntos ciegos.
// Módulo PURO: la lectura vive en `db.ts`, y aquí se prueba sin base.

import { extractDomain } from '../domains'
import { diaDeInstante } from '../fecha-co'
import { formatMoney } from '../portal/format'
import { fmtMoney } from '../money'
import { claveMarca } from './avisos'
import { diasDe, estadoDe, gravedad, proximoCobro } from './reglas'
import { dondeSeRenueva, type RegistroRdap } from './rdap'
import { haceCuanto } from './textos'
import type { Carril, Ciclo, Tipo, Vencimiento } from './tipos'

const DIA = 86_400_000

/** Plazo que se le supone a una cuenta sin fecha límite, contado desde que se envió. */
export const PLAZO_SUPUESTO_DIAS = 30

/** Más viejo que esto, el último sondeo ya no dice cómo está el sitio ahora. */
const SONDEO_VIGENTE_MS = 36 * 3_600_000

export type Filas = {
  proyectos: { id: number; titulo: string; estado: string | null; url: string | null }[]
  servicios: {
    id: number
    projectId: number | null
    nombre: string
    categoria: string
    proveedor: string | null
    url: string | null
    costo: number | null
    moneda: string | null
    ciclo: Ciclo | null
    vence: Date | null
    auto: boolean | null
  }[]
  monitores: {
    id: number
    projectId: number | null
    nombre: string
    url: string
    pausado: boolean | null
    estado: string | null
    revisado: Date | null
    ms: number | null
    certificado: Date | null
  }[]
  incidentes: { monitorId: number; desde: Date }[]
  cobros: {
    id: number
    projectId: number | null
    numero: string
    doc: string
    moneda: string
    totalCents: number
    emitida: Date | null
    vence: Date | null
    cliente: string | null
  }[]
  /** Ingresos pendientes del libro contable, que no tienen documento. */
  libro: { id: number; projectId: number | null; descripcion: string | null; vence: Date | null; cliente: string | null }[]
  hitos: { id: number; projectId: number; titulo: string; vence: Date | null }[]
  seguimientos: { id: number; projectId: number | null; titulo: string; accion: string | null; vence: Date | null; cliente: string | null }[]
  rdap: RegistroRdap
}

// Direcciones que presta el alojamiento: `a.vercel.app` y `b.vercel.app` son dos
// sitios distintos, no dos subdominios de uno propio.
const PRESTADOS = ['vercel.app', 'netlify.app', 'github.io', 'pages.dev', 'web.app', 'onrender.com', 'herokuapp.com', 'fly.dev']

/** El sitio al que pertenece una URL o un nombre suelto, para juntar sus piezas. */
export function sitioDe(texto: string | null | undefined): string | null {
  const t = texto?.trim().toLowerCase()
  if (!t) return null
  let host: string | null
  try {
    host = new URL(/^[a-z]+:\/\//.test(t) ? t : `https://${t}`).hostname
  } catch {
    host = extractDomain(t)
  }
  if (!host || !host.includes('.')) return null
  return esPrestado(host) ? host : extractDomain(host)
}

export const esPrestado = (host: string): boolean => PRESTADOS.some((p) => host === p || host.endsWith(`.${p}`))

export type EstadoCelda = 'cubierto' | 'a-medias' | 'ciego' | 'pausado' | 'no-aplica'
export type Vigilado = 'dominio' | 'certificado' | 'sitio' | 'pagos'
export type Celda = {
  estado: EstadoCelda
  /** Qué se sabe o qué falta, en una frase. */
  motivo: string
  /** Cómo se tapa el hueco. */
  arreglo?: { texto: string; href?: string; hacer?: 'fecha' | 'consultar' | 'anotar'; id?: number; sitio?: string }
}
// Lo pausado pesa menos que lo cubierto: una vigilancia apagada a propósito no
// le quita mérito a otra que sí corre sobre el mismo sitio.
const HUECO: Record<EstadoCelda, number> = { 'no-aplica': 0, pausado: 1, cubierto: 2, 'a-medias': 3, ciego: 4 }
/** Con dos dominios o dos sitios en el mismo carril, la celda cuenta el que está peor. */
const peorDe = (a: Celda, b: Celda): Celda => (HUECO[b.estado] >= HUECO[a.estado] ? b : a)

export type FilaCobertura = { carril: Carril; celdas: Record<Vigilado, Celda> }

/** Un sitio vigilado late en la línea de hoy aunque no tenga nada por vencer. */
export type Pulso = 'bien' | 'lento' | 'caido' | 'pausado' | null

export type Tablero = {
  vencimientos: Vencimiento[]
  carriles: (Carril & { pulso: Pulso })[]
  cobertura: FilaCobertura[]
  /** Anotado pero sin fecha: no se puede dibujar, pero sí hay que poder ponérsela. */
  sinFecha: SinFecha[]
}
export type SinFecha = { id: number; tipo: 'dominio' | 'servicio' | 'llave'; nombre: string; auto: boolean; ciclo: Ciclo | null }

export function armar(f: Filas, ahora: number): Tablero {
  const proyectos = new Map(f.proyectos.map((p) => [p.id, p]))
  const activo = (id: number | null) => (id != null ? proyectos.get(id)?.estado === 'activo' : false)

  // ── ¿De qué proyecto es cada sitio? ──────────────────────────────────────
  // Lo que alguien enlazó a mano pesa más que una URL que coincide, y un
  // proyecto activo más que su versión ya entregada con el mismo dominio.
  const duenos = new Map<string, { id: number; peso: number }>()
  const reclamar = (sitio: string | null, id: number | null, peso: number) => {
    if (!sitio || id == null || !proyectos.has(id)) return
    const total = peso + (activo(id) ? 10 : 0)
    if ((duenos.get(sitio)?.peso ?? -1) < total) duenos.set(sitio, { id, peso: total })
  }
  const sitioServicio = (s: { url: string | null; nombre: string }) => sitioDe(s.url) ?? sitioDe(s.nombre)
  for (const s of f.servicios) if (s.categoria === 'domain') reclamar(sitioServicio(s), s.projectId, 3)
  for (const m of f.monitores) reclamar(sitioDe(m.url), m.projectId, 2)
  for (const p of f.proyectos) reclamar(sitioDe(p.url), p.id, 1)

  const carriles = new Map<string, Carril & { pulso: Pulso }>()
  const carril = (projectId: number | null, sitio: string | null, resto: 'cobros' | 'cuenta' = 'cuenta'): string => {
    const id = activo(projectId) ? projectId : ((sitio ? duenos.get(sitio)?.id : undefined) ?? (projectId != null && proyectos.has(projectId) ? projectId : null))
    const c: Carril =
      id != null
        ? { clave: `p${id}`, titulo: proyectos.get(id)!.titulo, clase: 'proyecto', proyectoId: id }
        : sitio
          ? { clave: `s:${sitio}`, titulo: sitio, clase: 'sitio', proyectoId: null }
          : resto === 'cobros'
            ? { clave: 'cobros', titulo: 'Cobros', clase: 'cobros', proyectoId: null }
            : { clave: 'cuenta', titulo: 'Tu cuenta', clase: 'cuenta', proyectoId: null }
    if (!carriles.has(c.clave)) carriles.set(c.clave, { ...c, pulso: null })
    return c.clave
  }

  const vs: Vencimiento[] = []
  const poner = (tipo: Tipo, id: number, v: Omit<Vencimiento, 'clave' | 'tipo' | 'id' | 'marca'> & { marca?: string | null; clave?: string }) =>
    vs.push({ clave: `${tipo}:${id}`, tipo, id, marca: claveMarca(tipo, id), ...v })

  const cobertura = new Map<string, FilaCobertura>()
  const celdas = (clave: string): Record<Vigilado, Celda> => {
    let fila = cobertura.get(clave)
    if (!fila) {
      const { pulso: _, ...c } = carriles.get(clave)!
      const nada: Celda = { estado: 'no-aplica', motivo: 'Aquí no hay nada que vigilar.' }
      fila = { carril: c, celdas: { dominio: nada, certificado: nada, sitio: nada, pagos: nada } }
      cobertura.set(clave, fila)
    }
    return fila.celdas
  }

  // ── Dominios, llaves y servicios ─────────────────────────────────────────
  const sinFecha: SinFecha[] = []
  const conFechaYa = new Set(f.servicios.filter((s) => s.categoria === 'domain' && s.vence).map(sitioServicio))
  for (const s of f.servicios) {
    const esDominio = s.categoria === 'domain'
    const tipo = esDominio ? 'dominio' : s.categoria === 'token' ? 'llave' : 'servicio'
    const sitio = esDominio ? sitioServicio(s) : null
    const recurrente = s.ciclo === 'monthly' || s.ciclo === 'quarterly' || s.ciclo === 'annual'
    // Una llave no se renueva sola aunque el formulario de costos traiga la casilla marcada.
    const auto = tipo === 'llave' ? false : (s.auto ?? true)
    const conFecha = !!s.vence
    // Un servicio gratis o por uso sin fecha no es un vencimiento ni un hueco.
    if (!conFecha && !esDominio && !(recurrente && (s.costo ?? 0) > 0) && tipo !== 'llave') continue
    // El mismo dominio anotado dos veces (el registro y su renovación): si una
    // de las dos filas tiene la fecha, está cubierto.
    if (!conFecha && esDominio && sitio && conFechaYa.has(sitio)) continue

    const c = carril(s.projectId, sitio)
    const ficha = f.rdap[String(s.id)]
    const lugar = dondeSeRenueva(s.proveedor ?? ficha?.registrador)
    const costo = s.costo ? fmtMoney(s.costo, s.moneda ?? 'USD', s.moneda === 'COP' ? 0 : 2) : null
    const vence = s.vence ? (tipo === 'servicio' && auto ? proximoCobro(s.vence.getTime(), s.ciclo, ahora) : s.vence.getTime()) : null

    if (!conFecha) sinFecha.push({ id: s.id, tipo, nombre: esDominio ? (sitio ?? s.nombre) : s.nombre, auto, ciclo: s.ciclo })
    else {
      poner(tipo, s.id, {
        nombre: esDominio ? (sitio ?? s.nombre) : s.nombre,
        carril: c,
        vence,
        auto,
        ciclo: s.ciclo,
        detalle: costo,
        quien: lugar?.nombre ?? null,
        comprobada: esDominio ? (ficha?.ok ?? null) : undefined,
        antes: esDominio && ficha?.cambio && ahora - ficha.cambio < 30 * DIA ? (ficha.antes ?? null) : undefined,
        enlace: '/admin/costs',
        sitio: esDominio && sitio ? `https://${sitio}` : null,
      })
    }

    if (esDominio) {
      const fila = celdas(c)
      fila.dominio = peorDe(fila.dominio, !conFecha
        ? {
            estado: 'ciego',
            motivo: `${sitio ?? s.nombre} está anotado, pero sin fecha: vencería sin aviso.`,
            arreglo: sitio ? { texto: 'Buscar la fecha', hacer: 'consultar', id: s.id } : { texto: 'Poner la fecha', hacer: 'fecha', id: s.id },
          }
        : ficha?.ok
          ? { estado: 'cubierto', motivo: `La fecha la confirmó el registro ${haceCuanto(ficha.ok, ahora)}.` }
          : {
              estado: 'a-medias',
              motivo: 'Tiene fecha, pero el registro todavía no la ha confirmado: puede estar vieja.',
              arreglo: { texto: 'Comprobar la fecha', hacer: 'consultar', id: s.id },
            })
    } else if (tipo === 'llave' || (recurrente && (s.costo ?? 0) > 0)) {
      const p = celdas(c)
      p.pagos = peorDe(p.pagos, conFecha
        ? { estado: 'cubierto', motivo: 'Todo lo que se paga o caduca aquí tiene fecha.' }
        : {
            estado: 'ciego',
            motivo: tipo === 'llave'
              ? `${s.nombre} no tiene fecha: caducaría sin aviso.`
              : `${s.nombre} se paga ${s.ciclo === 'monthly' ? 'cada mes' : s.ciclo === 'annual' ? 'cada año' : 'cada tres meses'} y no tiene fecha.`,
            arreglo: { texto: 'Poner la fecha', hacer: 'fecha', id: s.id },
          })
    }
  }

  // ── Sitios y certificados ────────────────────────────────────────────────
  const caidas = new Map(f.incidentes.map((i) => [i.monitorId, i.desde.getTime()]))
  for (const m of f.monitores) {
    const sitio = sitioDe(m.url)
    const c = carril(m.projectId, sitio)
    const lane = carriles.get(c)!
    const fila = celdas(c)

    if (m.pausado) {
      // Lo pausó Mike: ni es una alerta ni está cubierto. Se dice y ya.
      lane.pulso ??= 'pausado'
      const arreglo = { texto: 'Ver en Monitoreo', href: '/admin/monitors' }
      fila.sitio = peorDe(fila.sitio, { estado: 'pausado', motivo: 'La vigilancia está en pausa: si se cae, nadie avisa.', arreglo })
      fila.certificado = peorDe(fila.certificado, { estado: 'pausado', motivo: 'En pausa junto con la vigilancia del sitio.', arreglo })
      continue
    }

    const vigente = !!m.revisado && ahora - m.revisado.getTime() < SONDEO_VIGENTE_MS
    const pulso: Pulso = !vigente ? null : m.estado === 'down' ? 'caido' : m.estado === 'degraded' ? 'lento' : m.estado === 'up' ? 'bien' : null
    // Con varios sondeos en un mismo carril manda el peor.
    const peor: Pulso[] = ['caido', 'lento', 'bien', 'pausado', null]
    if (peor.indexOf(pulso) < peor.indexOf(lane.pulso)) lane.pulso = pulso

    if (pulso === 'caido' || pulso === 'lento') {
      poner('sitio', m.id, {
        nombre: m.nombre,
        carril: c,
        vence: null,
        auto: false,
        salud: pulso,
        desde: caidas.get(m.id) ?? null,
        detalle: pulso === 'lento' && m.ms != null ? `${(m.ms / 1000).toFixed(1).replace('.', ',')} s` : null,
        enlace: '/admin/monitors',
        sitio: m.url,
      })
    }
    fila.sitio = peorDe(fila.sitio, vigente
      ? { estado: 'cubierto', motivo: `Se revisa solo. Última vez ${haceCuanto(m.revisado!.getTime(), ahora)}.` }
      : { estado: 'ciego', motivo: m.revisado ? `Nadie lo revisa ${haceCuanto(m.revisado.getTime(), ahora).replace('hace', 'desde hace')}.` : 'Está anotado, pero todavía no se ha revisado nunca.', arreglo: { texto: 'Ver en Monitoreo', href: '/admin/monitors' } })

    if (m.certificado) {
      poner('certificado', m.id, {
        nombre: m.nombre,
        carril: c,
        vence: m.certificado.getTime(),
        auto: true,
        enlace: '/admin/monitors',
        sitio: m.url,
      })
      fila.certificado = peorDe(fila.certificado, { estado: 'cubierto', motivo: 'Se lee la fecha del certificado cada 12 horas.' })
    } else if (m.url.startsWith('https:')) {
      fila.certificado = peorDe(fila.certificado, { estado: 'ciego', motivo: 'No se ha podido leer la fecha del certificado.', arreglo: { texto: 'Ver en Monitoreo', href: '/admin/monitors' } })
    }
  }

  // ── Cobros ───────────────────────────────────────────────────────────────
  for (const x of f.cobros) {
    const emitida = x.emitida?.getTime() ?? null
    if (!x.vence && emitida == null) continue
    poner('cobro', x.id, {
      nombre: x.numero,
      carril: carril(x.projectId, null, 'cobros'),
      vence: x.vence ? x.vence.getTime() : (diaDeInstante(emitida!) + PLAZO_SUPUESTO_DIAS) * DIA,
      auto: false,
      supuesta: !x.vence,
      desde: emitida,
      detalle: formatMoney(x.totalCents, x.moneda),
      quien: x.cliente,
      // Las facturas del portal ya las vigila invoices-overdue, que además le escribe al cliente.
      avisaAparte: x.doc !== 'cuenta_cobro',
      enlace: x.doc === 'cuenta_cobro' ? `/admin/cuentas-cobro/${x.id}` : '/admin/portal/facturas',
    })
  }
  for (const x of f.libro) {
    if (!x.vence) continue
    poner('cobro', x.id, {
      clave: `libro:${x.id}`,
      nombre: x.descripcion?.trim() || 'Ingreso pendiente',
      carril: carril(x.projectId, null, 'cobros'),
      vence: x.vence.getTime(),
      auto: false,
      quien: x.cliente,
      marca: null,
      enlace: '/admin/finances',
    })
  }

  // ── Compromisos ──────────────────────────────────────────────────────────
  for (const h of f.hitos) {
    if (!h.vence) continue
    poner('hito', h.id, { nombre: h.titulo, carril: carril(h.projectId, null), vence: h.vence.getTime(), auto: false, enlace: '/admin/portal/hitos' })
  }
  for (const s of f.seguimientos) {
    if (!s.vence) continue
    poner('seguimiento', s.id, {
      nombre: s.titulo,
      carril: carril(s.projectId, null),
      vence: s.vence.getTime(),
      auto: false,
      detalle: s.accion,
      quien: s.cliente,
      enlace: '/admin/seguimiento',
    })
  }

  // ── Lo que un proyecto activo tiene publicado y nadie vigila ─────────────
  for (const p of f.proyectos) {
    if (p.estado !== 'activo') continue
    const sitio = sitioDe(p.url)
    if (!sitio) continue
    const dueno = duenos.get(sitio)?.id
    // Otro proyecto activo ya responde por este sitio: no se cuenta dos veces.
    if (dueno != null && dueno !== p.id && activo(dueno)) continue
    const c = carril(p.id, sitio)
    const fila = celdas(c)
    if (fila.dominio.estado === 'no-aplica') {
      fila.dominio = esPrestado(sitio)
        ? { estado: 'no-aplica', motivo: 'Usa una dirección prestada por el alojamiento: no vence.' }
        : { estado: 'ciego', motivo: `${sitio} no está anotado: vencería sin aviso.`, arreglo: { texto: 'Anotar el dominio', hacer: 'anotar', sitio } }
    }
    if (fila.sitio.estado === 'no-aplica') {
      const arreglo = { texto: 'Vigilar el sitio', href: `/admin/monitors?project=${p.id}` }
      fila.sitio = { estado: 'ciego', motivo: 'Está publicado y nadie revisa si abre.', arreglo }
      fila.certificado = { estado: 'ciego', motivo: 'Su certificado se empieza a leer cuando se vigila el sitio.', arreglo }
    }
  }

  // ── Orden: primero el carril con lo más grave, luego lo que vence antes ──
  const nota = new Map<string, { g: number; d: number }>()
  for (const v of vs) {
    const g = gravedad(v, estadoDe(v, ahora) ?? 'ok')
    const d = diasDe(v, ahora) ?? 0
    const n = nota.get(v.carril)
    nota.set(v.carril, { g: Math.max(n?.g ?? 0, g), d: Math.min(n?.d ?? Infinity, d) })
  }
  const conMarcas = [...carriles.values()]
    .filter((c) => nota.has(c.clave))
    .sort((a, b) => nota.get(b.clave)!.g - nota.get(a.clave)!.g || nota.get(a.clave)!.d - nota.get(b.clave)!.d)

  const huecos = (x: FilaCobertura) => Object.values(x.celdas).filter((c) => c.estado === 'ciego').length
  return {
    vencimientos: vs,
    carriles: conMarcas,
    sinFecha,
    cobertura: [...cobertura.values()]
      .filter((x) => Object.values(x.celdas).some((c) => c.estado !== 'no-aplica'))
      .sort((a, b) => huecos(b) - huecos(a) || a.carril.titulo.localeCompare(b.carril.titulo, 'es')),
  }
}
