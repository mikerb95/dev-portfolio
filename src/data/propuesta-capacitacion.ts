// Contenido y valores de la propuesta de capacitación en IA por sesiones: la
// página /propuesta/capacitacion-ia y el PDF que sale de ella. Es genérica, se
// le manda a cualquier empresa, así que aquí no va el nombre de ninguna.
//
// Quien la recibe no conoce la plataforma ni tiene por qué saber de IA. Regla
// para editar estos textos: palabras de todos los días, y si un término hace
// falta (Claude, instrucción, agente), se explica donde aparece por primera vez.
//
// No reutiliza CAPACITACION de tarifario.ts a propósito: aquel es el precio
// público de una sesión única de 8 horas y además alimenta al asesor de la
// burbuja. Este es un programa de sesiones de 3 horas con valores propios.
//
// Si algo cambia aquí, el PDF no se entera solo: hay que volver a generarlo con
// `npm run propuesta:pdf`.

import type { Voto } from '../lib/motion/propuesta-guion'

export const HORAS_SESION = 3

/** Dibujo animado de cada ficha. Solo se ve en la página, no en el PDF. */
export type Dibujo =
  | 'procesos' | 'tareas' | 'nivel'
  | 'pedir' | 'repetir' | 'terminar'
  | 'ventas' | 'finanzas' | 'operaciones' | 'gerencia'

/** De la encuesta al material, en el orden en que pasa. */
export const ETAPAS = [
  {
    titulo: 'Encuesta',
    texto: 'En 15\u00a0minutos, cada persona cuenta su área, su cargo, sus tareas y si ya usa la IA.',
  },
  {
    titulo: 'Preparación',
    texto: 'Con eso y con documentos de su empresa se arman los ejercicios.',
  },
  {
    titulo: 'Sesiones',
    texto: `Son tres, de ${HORAS_SESION}\u00a0horas. Se explica, se practica y se termina un trabajo real.`,
  },
  {
    titulo: 'Material',
    texto: 'Cada persona conserva las guías de su área y recibe una constancia.',
  },
]

// ── La sesión, contada con personas de ejemplo ───────────────────────────────

/** Un color por área: el mismo en su celular y en lo que podrá hacer. */
export type Color = 'ember' | 'violet' | 'lime' | 'cyan'

export interface Persona {
  nombre: string
  area: string
  color: Color
}

export const LAURA: Persona = { nombre: 'Laura', area: 'Ventas', color: 'ember' }

/**
 * El mismo tema de la pantalla en tres celulares. Las tres frases empiezan
 * igual a propósito: lo único que cambia es lo que depende del trabajo de cada
 * persona, y eso es justo lo que se quiere mostrar.
 */
export const MISMO_TEMA: { persona: Persona; pida: string; saque: string }[] = [
  {
    persona: LAURA,
    pida: 'Pida el resumen de una reunión con un cliente:',
    saque: 'qué necesita y para cuándo.',
  },
  {
    persona: { nombre: 'Andrés', area: 'Finanzas', color: 'violet' },
    pida: 'Pida el resumen de un contrato:',
    saque: 'valores y fechas de pago.',
  },
  {
    persona: { nombre: 'Camila', area: 'Operaciones', color: 'lime' },
    pida: 'Pida el resumen de un acta:',
    saque: 'tareas, responsables y fechas.',
  },
]

/**
 * El grupo de la portada, en el orden en que responde. Son ficticios y la página
 * lo dice. `pregunta` es lo que cada quien le pide a la IA sobre un mismo
 * documento.
 */
export const SALA: { persona: Persona; pregunta: string; voto: Voto }[] = [
  { persona: LAURA, pregunta: '¿Qué necesita el cliente?', voto: 'reviso' },
  { persona: { nombre: 'Andrés', area: 'Finanzas', color: 'violet' }, pregunta: '¿Cuánto se paga y cuándo?', voto: 'reviso' },
  { persona: { nombre: 'Camila', area: 'Operaciones', color: 'lime' }, pregunta: '¿Qué tareas quedaron?', voto: 'uso' },
  { persona: { nombre: 'Sofía', area: 'Gerencia', color: 'cyan' }, pregunta: '¿Qué hay que decidir?', voto: 'reviso' },
]

/** Lo que cada persona se lleva cuando terminan las sesiones. */
export const CONSERVA = [
  {
    titulo: 'Guías',
    texto: 'El paso a paso de lo que se practicó en su área.',
  },
  {
    titulo: 'Instrucciones',
    texto: 'Textos ya probados para pedirle tareas a la IA.',
  },
  {
    titulo: 'Constancia',
    texto: 'De su asistencia, con su nombre, su área y las horas.',
  },
  {
    titulo: 'Acceso',
    texto: '3\u00a0meses más en la plataforma al terminar.',
  },
]

// ── El programa ──────────────────────────────────────────────────────────────

export interface Sesion {
  titulo: string
  puntos: string[]
  /** Con qué queda cada persona al terminar la sesión. */
  resultado: string
  dibujo: Dibujo
}

/** El programa principal, el de 3 sesiones. */
export const PROGRAMA: Sesion[] = [
  {
    titulo: 'Entender la IA y pedirle bien las cosas',
    puntos: [
      'Qué es la IA, en qué ayuda y en qué se equivoca',
      'Cómo pedirle algo para que la respuesta sirva',
      'Cómo revisar lo que responde antes de usarlo',
      'Qué datos no se deben compartir, según la ley de protección de datos (Ley\u00a01581 de 2012)',
    ],
    resultado: 'Cada persona resuelve con la IA una tarea real de su cargo.',
    dibujo: 'pedir',
  },
  {
    titulo: 'Dejar Claude listo para el trabajo diario',
    puntos: [
      'Dejarle explicado su cargo, para no repetirlo cada vez',
      'Enseñarle los pasos de un trabajo que se repite',
      'Conectarlo con el correo y los archivos',
      'Programar tareas que Claude hace solo cada semana',
    ],
    resultado: 'Cada persona deja guardado un trabajo que repite y lo pide con una frase.',
    dibujo: 'repetir',
  },
  {
    titulo: 'Terminar trabajos completos',
    puntos: [
      'Convertir un encargo en un informe o una presentación',
      'Usarlo para consultar páginas web y llenar formularios',
      'Qué es un agente: una IA que hace varios pasos seguidos sin que se los pidan uno por uno (se arma uno en vivo)',
    ],
    resultado: 'Cada persona termina y revisa un documento real de su trabajo.',
    dibujo: 'terminar',
  },
]

/**
 * Resultados por área. La propuesta es genérica, así que son cuatro áreas que
 * casi toda empresa tiene; la página aclara que las definitivas salen de la
 * encuesta.
 */
export const AREAS: { nombre: string; color: Color; podra: string; dibujo: Dibujo }[] = [
  {
    nombre: 'Ventas',
    dibujo: 'ventas',
    color: 'ember',
    podra: 'Convertir las notas de una reunión en una propuesta.',
  },
  {
    nombre: 'Finanzas',
    dibujo: 'finanzas',
    color: 'violet',
    podra: 'Comparar los gastos de dos meses y explicar las diferencias.',
  },
  {
    nombre: 'Operaciones',
    dibujo: 'operaciones',
    color: 'lime',
    podra: 'Sacar las tareas y las fechas de un documento largo.',
  },
  {
    nombre: 'Gerencia',
    dibujo: 'gerencia',
    color: 'cyan',
    podra: 'Comparar varios proveedores en una sola tabla antes de decidir.',
  },
]

// ── Opciones y valores ───────────────────────────────────────────────────────

interface OpcionBase {
  sesiones: number
  descripcion: string
  /** Lo que cambia frente al programa completo, si algo cambia. */
  detalle?: string
  /** Valores totales para el equipo, en pesos y en cifras cerradas. */
  presencial: number
  /** Un poco menos que la presencial. */
  virtual: number
  principal?: boolean
}

const OPCIONES_BASE: OpcionBase[] = [
  {
    sesiones: 2,
    descripcion: 'Lo esencial: entender la IA, dejar Claude listo y terminar un documento real.',
    detalle: 'No incluye el uso en páginas web ni los agentes.',
    presencial: 600_000,
    virtual: 500_000,
  },
  {
    sesiones: PROGRAMA.length,
    descripcion: 'El programa completo: todo lo que se describe en esta propuesta.',
    presencial: 800_000,
    virtual: 700_000,
    principal: true,
  },
  {
    sesiones: 4,
    descripcion: 'El programa completo, con más tiempo para practicar cada tema.',
    detalle: 'Además, cada área arma su propio agente.',
    presencial: 1_100_000,
    virtual: 1_000_000,
  },
]

export const OPCIONES = OPCIONES_BASE.map((o) => ({
  ...o,
  horas: o.sesiones * HORAS_SESION,
}))

/** Lo que va en las tres opciones por igual. */
export const INCLUYE = [
  'Encuesta a cada persona',
  'Plataforma con su logo',
  'Ejercicios a su medida',
  'Guías e instrucciones',
  'Constancia de asistencia',
  '3\u00a0meses más de acceso',
]

/** Lo que pone la empresa. */
export const NECESITAMOS = [
  {
    titulo: 'Documentos',
    texto: 'Tres o cuatro documentos de trabajo, una semana antes de empezar.',
  },
  {
    titulo: 'Computadores',
    texto: 'Uno con internet para cada persona. El celular puede ser el suyo.',
  },
  {
    titulo: 'Salón',
    texto: 'Si es presencial, con proyector o televisor e internet.',
  },
  {
    titulo: 'Claude',
    texto: 'Una cuenta de pago por persona (Pro o Team). Su empresa la paga aparte.',
  },
]

const PESOS = new Intl.NumberFormat('es-CO', { maximumFractionDigits: 0 })

/** "$1.100.000", sin el "COP": la página ya dice que son pesos colombianos. */
export const pesos = (valor: number): string => `$${PESOS.format(valor)}`
