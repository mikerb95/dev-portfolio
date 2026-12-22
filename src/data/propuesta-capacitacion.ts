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

export const HORAS_SESION = 3

/** De la encuesta al material, en el orden en que pasa. */
export const ETAPAS = [
  {
    titulo: 'Encuesta',
    texto: 'Cada persona cuenta su área, su cargo, las tareas que repite y si ya usa la IA. Toma 15\u00a0minutos.',
  },
  {
    titulo: 'Preparación',
    texto: 'Con esas respuestas y sus documentos se arman los ejercicios de cada área.',
  },
  {
    titulo: 'Sesiones',
    texto: `Tres sesiones de ${HORAS_SESION}\u00a0horas: se explica, se practica y se termina un trabajo real.`,
  },
  {
    titulo: 'Material',
    texto: 'Cada persona conserva las guías de su área y recibe una constancia de asistencia.',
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

/** Lo que cada persona se lleva cuando terminan las sesiones. */
export const CONSERVA = [
  {
    titulo: 'Guías de su área',
    texto: 'El paso a paso de lo que se practicó, en páginas cortas.',
  },
  {
    titulo: 'Instrucciones para copiar',
    texto: 'Textos ya probados para pedirle a la IA las tareas de su área.',
  },
  {
    titulo: 'Constancia de asistencia',
    texto: 'Con su nombre, su área y las horas de la capacitación.',
  },
  {
    titulo: '3\u00a0meses de acceso',
    texto: 'La página sigue abierta ese tiempo después de la última sesión.',
  },
]

// ── El programa ──────────────────────────────────────────────────────────────

export interface Sesion {
  titulo: string
  puntos: string[]
  /** Con qué queda cada persona al terminar la sesión. */
  resultado: string
}

/** El programa principal, el de 3 sesiones. */
export const PROGRAMA: Sesion[] = [
  {
    titulo: 'Entender la IA y pedirle bien las cosas',
    puntos: [
      'Qué es la IA, en qué ayuda y en qué se equivoca',
      'Cómo pedirle algo para que la respuesta sirva',
      'Cómo revisar lo que responde antes de usarlo',
      'Qué datos no se deben compartir (Ley\u00a01581 de 2012)',
    ],
    resultado: 'Cada persona resuelve con la IA una tarea real de su cargo.',
  },
  {
    titulo: 'Dejar Claude listo para el trabajo diario',
    puntos: [
      'Guardar la información del cargo una sola vez',
      'Guardar los pasos de un trabajo que se repite',
      'Conectarlo con el correo y los archivos',
      'Programar trabajos que se hacen solos, cada semana',
    ],
    resultado: 'Cada persona deja guardado un trabajo que repite y lo pide con una frase.',
  },
  {
    titulo: 'Terminar trabajos completos',
    puntos: [
      'Pasar de un encargo a un informe o una presentación',
      'Usar Claude para consultar páginas y llenar formularios',
      'Qué es un agente: una IA que hace varios pasos seguidos sin que se los pidan uno por uno. Se arma uno en vivo',
    ],
    resultado: 'Cada persona termina y revisa un documento real de su trabajo.',
  },
]

/**
 * Resultados por área. La propuesta es genérica, así que son cuatro áreas que
 * casi toda empresa tiene; la página aclara que las definitivas salen de la
 * encuesta.
 */
export const AREAS: { nombre: string; color: Color; podra: string }[] = [
  {
    nombre: 'Ventas',
    color: 'ember',
    podra: 'Preparar una propuesta con las notas de una reunión y escribir los correos de seguimiento.',
  },
  {
    nombre: 'Finanzas',
    color: 'violet',
    podra: 'Comparar los gastos de dos meses, explicar las diferencias y armar el informe.',
  },
  {
    nombre: 'Operaciones',
    color: 'lime',
    podra: 'Sacar de un documento largo las tareas, los responsables y las fechas de entrega.',
  },
  {
    nombre: 'Gerencia',
    color: 'cyan',
    podra: 'Comparar proveedores en una sola tabla y definir cómo se usa la IA en la empresa.',
  },
]

// ── Opciones y valores ───────────────────────────────────────────────────────

/** La modalidad virtual cuesta 10 % menos que la presencial. */
const FACTOR_VIRTUAL = 0.9

interface OpcionBase {
  sesiones: number
  descripcion: string
  /** Lo que cambia frente al programa completo, si algo cambia. */
  detalle?: string
  /** Valor total para el equipo, en pesos. */
  presencial: number
  principal?: boolean
}

const OPCIONES_BASE: OpcionBase[] = [
  {
    sesiones: 2,
    descripcion: 'Lo esencial: entender la IA, dejar Claude listo y terminar un documento real.',
    detalle: 'No incluye el uso en el navegador ni los agentes.',
    presencial: 800_000,
  },
  {
    sesiones: PROGRAMA.length,
    descripcion: 'El programa completo: todo lo que se describe en esta propuesta.',
    presencial: 1_100_000,
    principal: true,
  },
  {
    sesiones: 4,
    descripcion: 'El programa completo, con más tiempo para practicar cada tema.',
    detalle: 'Además, cada área arma su propio agente.',
    presencial: 1_400_000,
  },
]

export const OPCIONES = OPCIONES_BASE.map((o) => ({
  ...o,
  horas: o.sesiones * HORAS_SESION,
  virtual: Math.round(o.presencial * FACTOR_VIRTUAL),
}))

/** Lo que va en las tres opciones por igual. */
export const INCLUYE = [
  'Encuesta antes de empezar',
  'Página web con el logo de su empresa',
  'Ejercicios con sus documentos',
  'Guías e instrucciones para cada área',
  'Constancia de asistencia',
  '3\u00a0meses más de acceso a la página',
]

/** Lo que pone la empresa. */
export const NECESITAMOS = [
  {
    titulo: 'Documentos',
    texto: 'Tres o cuatro documentos de trabajo, una semana antes de la primera sesión.',
  },
  {
    titulo: 'Equipos',
    texto: 'Un computador con internet para cada persona. El celular puede ser el suyo.',
  },
  {
    titulo: 'Salón',
    texto: 'Solo si es presencial: un espacio con proyector o televisor e internet.',
  },
  {
    titulo: 'Cuentas de Claude',
    texto: 'Un plan de pago por persona (Pro o Team). Lo contrata la empresa, aparte de estos valores.',
  },
]

const PESOS = new Intl.NumberFormat('es-CO', { maximumFractionDigits: 0 })

/** "$1.100.000", sin el "COP": la página ya dice que son pesos colombianos. */
export const pesos = (valor: number): string => `$${PESOS.format(valor)}`
