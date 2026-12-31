// Reglas del alta de un cliente con su proyecto (docs/plan-asistente.md,
// "Ampliación: alta de cliente completa"): cómo se reparte lo que paga, qué
// hitos hacen falta para eso, qué nombres se parecen y qué slug lleva.
//
// El modelo entrega lo que dijo Mike ("mitad de anticipo"); quien hace las
// cuentas es este módulo. Los errores están escritos para que el modelo sepa
// qué preguntar.
//
// Módulo PURO: la escritura en la base vive en alta-cliente.ts.

import { HITOS, type ReglasPlano } from '../data/plano'
import type { Moneda } from '../data/tarifario'
import { slugify } from './capacitacion/tipos'
import { formatFechaCorta, parseFechaCalendario } from './fecha-co'
import { fmtMoney } from './money'
import { PASO_PAGO, repartir, tramoPara } from './plano/pagos'

const sinTildes = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
const comparable = (s: string) => sinTildes(s).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()

export const montoTexto = (valor: number, moneda: Moneda) => `${fmtMoney(valor, moneda, moneda === 'USD' ? 2 : 0)} ${moneda}`

// ── Pagos e hitos ───────────────────────────────────────────────────────────

export type HitoPedido = { titulo: string; fecha?: string; descripcion?: string }
export type PagoPedido = {
  /** "inicio" (al firmar), el título de un hito, o "fecha" si va por calendario. */
  cuando: string
  porcentaje?: number
  valor?: number
  vence?: string
  yaPagado?: boolean
}

export type HitoAlta = { titulo: string; descripcion: string | null; fecha: string | null }
export type PagoAlta = { concepto: string; monto: number; pct: number | null; vence: string | null; yaPagado: boolean }

export type PlanAlta = {
  /** null = Mike no dijo el valor: se crea todo menos las cuentas. */
  total: number | null
  hitos: HitoAlta[]
  pagos: PagoAlta[]
  /** El reparto salió de las reglas de Plano y no de Mike: la tarjeta lo dice. */
  deReglas: boolean
}

export type PedidoAlta = {
  valorTotal?: number
  moneda: Moneda
  hitos?: HitoPedido[]
  pagos?: PagoPedido[]
  reglas: ReglasPlano
}

type Resultado<T> = ({ ok: true } & T) | { ok: false; error: string }
const mal = (error: string) => ({ ok: false as const, error })

const ANTICIPO = 'Anticipo al firmar'
const PAGO_UNICO = 'Pago único al firmar'
// Los mismos conceptos que escribe Plano (plano/pagos.ts): dos cuentas del
// mismo pago no pueden llamarse distinto según por dónde se crearon.
const alCumplir = (hito: string) => `Al cumplir: ${hito.charAt(0).toLowerCase()}${hito.slice(1)}`

const INICIO = new Set(['inicio', 'al inicio', 'firma', 'la firma', 'al firmar', 'anticipo', 'al arrancar', 'al iniciar', 'al empezar'])
const POR_FECHA = new Set(['fecha', 'por fecha'])

const suma = (xs: number[]) => xs.reduce((a, b) => a + b, 0)

/** Qué parte del total es, si da exacto: un "33,3 %" que nadie dijo confunde más de lo que ayuda. */
const pctExacto = (monto: number, total: number) => (Number.isInteger((monto * 100) / total) ? (monto * 100) / total : null)

/**
 * Cuánto es cada pago. Uno sin valor ni porcentaje es "el resto"; si ninguno lo
 * trae, van en partes iguales. La suma da siempre el total exacto: si lo que
 * dijo Mike no cuadra se devuelve el error, nunca se corrige en silencio.
 */
function montosDe(total: number | undefined, moneda: Moneda, pagos: PagoPedido[]): Resultado<{ total: number; montos: number[] }> {
  if (total === undefined) {
    if (pagos.some((p) => p.valor === undefined)) {
      return mal('Falta valorTotal: sin él no se puede calcular un pago dicho en porcentaje o sin valor. Pregúntale a Mike por cuánto es el proyecto.')
    }
    return { ok: true, total: suma(pagos.map((p) => p.valor!)), montos: pagos.map((p) => p.valor!) }
  }

  const paso = PASO_PAGO[moneda]
  const dePct = (pct: number) => Math.round((total * pct) / 100 / paso) * paso
  for (const p of pagos) {
    if (p.valor !== undefined && p.porcentaje !== undefined && Math.abs(p.valor - dePct(p.porcentaje)) > paso) {
      return mal(`El pago "${p.cuando}" trae un valor y un porcentaje que no coinciden. Pasa solo el que dijo Mike.`)
    }
  }

  const sinMonto = pagos.flatMap((p, i) => (p.valor === undefined && p.porcentaje === undefined ? [i] : []))
  if (sinMonto.length === pagos.length) return { ok: true, total, montos: repartir(total, pagos.map(() => 100 / pagos.length), moneda) }
  if (sinMonto.length > 1) return mal('Hay varios pagos sin porcentaje ni valor. Solo uno puede quedar como "el resto": pregúntale a Mike cuánto es cada uno.')

  const montos = pagos.map((p) => p.valor ?? (p.porcentaje === undefined ? 0 : dePct(p.porcentaje)))
  const diferencia = total - suma(montos)
  if (sinMonto.length === 1) {
    montos[sinMonto[0]!] = diferencia
    return { ok: true, total, montos }
  }

  const conPct = pagos.flatMap((p, i) => (p.valor === undefined ? [i] : []))
  if (conPct.length === pagos.length) {
    const pct = Math.round(suma(pagos.map((p) => p.porcentaje!)) * 100) / 100
    // "33,33 % cada uno" suma 99,99: es un tercio, no un error.
    if (Math.abs(pct - 100) > 0.11) return mal(`Los porcentajes suman ${pct} %, no 100 %. Pregúntale a Mike cómo queda el reparto.`)
  } else if (Math.abs(diferencia) > paso * conPct.length) {
    return mal(`Los pagos suman ${montoTexto(suma(montos), moneda)} y el valor total es ${montoTexto(total, moneda)}. Pregúntale a Mike cómo queda el reparto.`)
  }
  // Lo que se pierde al redondear lo absorbe el último porcentaje, como en Plano.
  if (conPct.length) montos[conPct.at(-1)!]! += diferencia
  return { ok: true, total, montos }
}

/** El reparto de Plano para ese monto, sobre los hitos de Mike si nombró alguno. */
function porReglas(total: number, moneda: Moneda, propios: HitoAlta[], reglas: ReglasPlano): PlanAlta {
  const tramo = tramoPara(total, moneda, reglas).pagos
  const montos = repartir(total, tramo.map((p) => p.pct), moneda)
  const tras = tramo.slice(1)
  const hitos = propios.length ? propios : tras.map((p) => ({ titulo: HITOS[p.hito].nombre, descripcion: null, fecha: null }))
  const pagos: PagoAlta[] = [
    { concepto: tras.length ? ANTICIPO : PAGO_UNICO, monto: montos[0]!, pct: tramo[0]!.pct, vence: null, yaPagado: false },
  ]
  tras.forEach((p, k) => {
    // Los pagos se reparten parejos entre los hitos y el último cae siempre en
    // el último. Si Mike nombró menos hitos que pagos, los que coinciden se
    // juntan: dos cuentas por la misma entrega no tendrían sentido.
    const concepto = alCumplir(hitos[Math.ceil(((k + 1) * hitos.length) / tras.length) - 1]!.titulo)
    const mismo = pagos.find((x) => x.concepto === concepto)
    if (mismo) {
      mismo.monto += montos[k + 1]!
      mismo.pct! += p.pct
    } else pagos.push({ concepto, monto: montos[k + 1]!, pct: p.pct, vence: null, yaPagado: false })
  })
  return { total, hitos, pagos, deReglas: true }
}

/** Reparte los pagos y deduce los hitos. No toca la base: todo sale de lo que se le pasa. */
export function planDeAlta({ valorTotal, moneda, hitos = [], pagos = [], reglas }: PedidoAlta): Resultado<{ plan: PlanAlta }> {
  const lista: HitoAlta[] = hitos.map((h) => ({ titulo: h.titulo, descripcion: h.descripcion || null, fecha: h.fecha ?? null }))
  const claves = lista.map((h) => comparable(h.titulo))
  const repetido = lista.find((_, i) => claves.indexOf(claves[i]!) !== i)
  if (repetido) return mal(`Hay dos hitos llamados "${repetido.titulo}". Ponles nombres distintos.`)
  for (const [que, valor] of [...hitos.map((h) => [`la fecha del hito "${h.titulo}"`, h.fecha] as const), ...pagos.map((p) => [`vence del pago "${p.cuando}"`, p.vence] as const)]) {
    if (valor && !parseFechaCalendario(valor)) return mal(`${que}: "${valor}" no es una fecha válida.`)
  }

  let plan: PlanAlta
  if (!pagos.length) {
    plan = valorTotal === undefined ? { total: null, hitos: lista, pagos: [], deReglas: false } : porReglas(valorTotal, moneda, lista, reglas)
  } else {
    const r = montosDe(valorTotal, moneda, pagos)
    if (!r.ok) return r
    const nombrados = lista.length > 0
    const porCalendario = pagos.filter((p) => POR_FECHA.has(comparable(p.cuando))).length
    const armados: PagoAlta[] = []
    let cuota = 0
    for (const [i, p] of pagos.entries()) {
      const clave = comparable(p.cuando)
      let hito = lista.find((h) => comparable(h.titulo) === clave)
      let concepto: string
      if (hito) concepto = alCumplir(hito.titulo)
      else if (INICIO.has(clave)) concepto = pagos.length === 1 ? PAGO_UNICO : ANTICIPO
      else if (POR_FECHA.has(clave)) {
        // Un pago por calendario no crea hito: el cliente vería en su portal una
        // línea de tiempo del proyecto llena de "Cuota 2", "Cuota 3".
        if (!p.vence) return mal('Un pago por fecha tiene que traer vence. Pregúntale a Mike qué día paga.')
        cuota++
        concepto = porCalendario === 1 ? `Pago del ${formatFechaCorta(parseFechaCalendario(p.vence))}` : `Cuota ${cuota} de ${porCalendario}`
      } else if (nombrados) {
        return mal(`El pago "${p.cuando}" no corresponde a ningún hito. Usa "inicio", "fecha" o uno de estos: ${hitos.map((h) => h.titulo).join(', ')}.`)
      } else {
        const titulo = p.cuando.trim()
        hito = { titulo: `${titulo.charAt(0).toUpperCase()}${titulo.slice(1)}`, descripcion: null, fecha: null }
        lista.push(hito)
        concepto = alCumplir(hito.titulo)
      }
      armados.push({ concepto, monto: r.montos[i]!, pct: p.porcentaje ?? pctExacto(r.montos[i]!, r.total), vence: p.vence ?? null, yaPagado: p.yaPagado === true })
    }
    plan = { total: r.total, hitos: lista, pagos: armados, deReglas: false }
  }

  const vacio = plan.pagos.find((p) => !(p.monto > 0))
  if (vacio) return mal(`El pago "${vacio.concepto}" queda en cero o por debajo. Pregúntale a Mike cuánto es cada pago.`)
  return { ok: true, plan }
}

/** Lo acordado, para la nota interna del proyecto: `projects` no tiene columna de precio. */
export function notaDeAlta(plan: PlanAlta, moneda: Moneda, hoy: string): string {
  const lineas = [`Alta desde el asistente del panel el ${hoy}.`]
  if (plan.total !== null) lineas.push(`Valor acordado: ${montoTexto(plan.total, moneda)}.`)
  if (plan.pagos.length) {
    lineas.push('Pagos:')
    for (const p of plan.pagos) {
      const estado = p.yaPagado ? 'ya pagado' : moneda === 'COP' ? 'cuenta de cobro en borrador' : 'sin cuenta de cobro (es en dólares)'
      const detalle = [montoTexto(p.monto, moneda), p.pct === null ? null : `(${p.pct} %)`, p.vence ? `vence el ${p.vence}` : null].filter(Boolean).join(' ')
      lineas.push(`- ${p.concepto}, ${detalle}, ${estado}`)
    }
  }
  return lineas.join('\n')
}

// ── Nombres parecidos ───────────────────────────────────────────────────────

const SOCIEDADES = new Set(['sas', 'sa', 'ltda', 'limitada', 'eu', 'esp', 'llc', 'inc', 'corp'])
// Palabras que comparten muchos negocios: por sí solas no dicen que sea el mismo.
const GENERICAS = new Set(
  'academia agencia almacen asociacion barberia bogota cafe cafeteria centro clinica colegio colombia comercializadora constructora consultorio consultores corporacion distribuidora empresa estudio fundacion grupo hotel inversiones laboratorio panaderia restaurante salon servicios soluciones spa taller tecnologia tienda veterinaria'.split(' ')
)

/** Sin tildes, mayúsculas, puntuación ni "S.A.S.": lo que de verdad distingue a un cliente. */
export function normalizarNombre(nombre: string): string {
  const palabras = comparable(nombre.replace(/\./g, '')).replace(/ s a s$/, ' sas').replace(/ s a$/, ' sa').split(' ')
  while (palabras.length > 1 && SOCIEDADES.has(palabras.at(-1)!)) palabras.pop()
  return palabras.join(' ')
}

/** Cuántas letras hay que cambiar para pasar de una palabra a la otra (Levenshtein). */
function distancia(a: string, b: string): number {
  let fila = Array.from({ length: b.length + 1 }, (_, j) => j)
  for (let i = 1; i <= a.length; i++) {
    const nueva = [i]
    for (let j = 1; j <= b.length; j++) {
      nueva[j] = Math.min(fila[j]! + 1, nueva[j - 1]! + 1, fila[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1))
    }
    fila = nueva
  }
  return fila[b.length]!
}

/**
 * ¿Es probable que sea el mismo? Iguales, uno contenido en el otro ("Gorillaz"
 * y "Gorillaz Barber") o con una letra cambiada. Entre personas, un solo nombre
 * de pila contenido en otro no dice nada: hay muchas Lauras.
 */
function seParecen(a: string, b: string, personas: boolean): boolean {
  const [x, y] = [normalizarNombre(a), normalizarNombre(b)]
  if (!x || !y) return false
  if (x === y) return true
  const [corto, largo] = [x.split(' '), y.split(' ')].sort((p, q) => p.length - q.length) as [string[], string[]]
  const contenido = corto.every((p) => largo.includes(p))
  if (contenido && (personas ? corto.length >= 2 : corto.some((p) => p.length >= 4 && !GENERICAS.has(p)))) return true
  const [jx, jy] = [x.replaceAll(' ', ''), y.replaceAll(' ', '')]
  const menor = Math.min(jx.length, jy.length)
  return menor >= 6 && distancia(jx, jy) <= (menor >= 10 ? 2 : 1)
}

export type ClienteNuevo = { empresa?: string | null; contacto?: string | null }

/** ¿El cliente nuevo se parece a una ficha que ya existe? Solo sirve para avisar, nunca para bloquear. */
export function clienteParecido(nuevo: ClienteNuevo, ficha: { nombre: string; empresa: string | null }): boolean {
  if (nuevo.empresa && ficha.empresa) {
    if (seParecen(nuevo.empresa, ficha.empresa, false)) return true
    // Dos empresas distintas con el mismo contacto: vale la pena mirarlo.
    return !!nuevo.contacto && seParecen(nuevo.contacto, ficha.nombre, true)
  }
  // En las fichas viejas la empresa puede estar escrita en el nombre.
  const deFicha = [ficha.nombre, ficha.empresa].filter((x): x is string => !!x)
  return deFicha.some((f) => (nuevo.empresa ? seParecen(nuevo.empresa, f, false) : false) || (nuevo.contacto ? seParecen(nuevo.contacto, f, true) : false))
}

// ── Slug ────────────────────────────────────────────────────────────────────

/** Título más cliente, para que no todos sean `pagina-web`. No repite el cliente si ya está en el título. */
export function slugProyecto(titulo: string, cliente: string): string {
  const base = slugify(titulo)
  const quien = slugify(normalizarNombre(cliente))
  if (!quien || `-${base}-`.includes(`-${quien}-`)) return base || 'proyecto'
  return slugify(`${titulo} ${normalizarNombre(cliente)}`)
}

/** El primero libre: `base`, `base-2`, `base-3`... La columna es UNIQUE. */
export function slugLibre(base: string, ocupados: ReadonlySet<string>): string {
  if (!ocupados.has(base)) return base
  let n = 2
  while (ocupados.has(`${base}-${n}`)) n++
  return `${base}-${n}`
}
