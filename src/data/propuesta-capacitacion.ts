// Contenido y valores de la propuesta de capacitación en IA por sesiones: la
// página /propuesta/capacitacion-ia y el PDF que sale de ella. Es genérica, se
// le manda a cualquier empresa, así que aquí no va el nombre de ninguna.
//
// No reutiliza CAPACITACION de tarifario.ts a propósito: aquel es el precio
// público de una sesión única de 8 horas y además alimenta al asesor de la
// burbuja. Este es un programa de sesiones de 3 horas con valores propios.
//
// Si algo cambia aquí, el PDF no se entera solo: hay que volver a generarlo con
// `npm run propuesta:pdf`.

export type Tema = 'fundamentos' | 'herramientas' | 'entregables' | 'agentes'

export const NOMBRE_TEMA: Record<Tema, string> = {
  fundamentos: 'Fundamentos',
  herramientas: 'Herramientas',
  entregables: 'Entregables',
  agentes: 'Agentes',
}

// ── La plataforma ────────────────────────────────────────────────────────────

/**
 * El tema del ejemplo, el mismo en la pantalla y en los tres celulares. Es uno
 * de Fundamentos a propósito: por eso va en cian, como su franja del programa.
 */
export const EN_PANTALLA = {
  tema: 'Cómo pedirle bien a la IA',
  pregunta: '¿Qué le falta a esta petición?',
  peticion: 'Escriba un correo de seguimiento',
  votos: [
    { opcion: 'El contexto', porcentaje: 78 },
    { opcion: 'El saludo', porcentaje: 22 },
  ],
}

export interface Celular {
  area: string
  /** Sin marca de género: "auxiliar", "líder" o "representante". */
  cargo: string
  /** El tema de la pantalla, aplicado al trabajo de ese cargo. */
  ejemplo: string
  /** Una actividad distinta en cada celular, para que se vean las tres. */
  actividad:
    | { tipo: 'voto' }
    | { tipo: 'revision'; peticion: string; respuesta: string }
    | { tipo: 'ejercicio'; pasos: { texto: string; hecho: boolean }[] }
}

export const CELULARES: Celular[] = [
  {
    area: 'Ventas',
    cargo: 'Representante comercial',
    ejemplo: 'Dígale a la IA qué cotizó, cuándo lo envió y qué respondió el cliente.',
    actividad: { tipo: 'voto' },
  },
  {
    area: 'Finanzas',
    cargo: 'Auxiliar contable',
    ejemplo: 'Dele la cartera de dos meses y pídale las tres variaciones más grandes.',
    actividad: {
      tipo: 'revision',
      peticion: 'Compare los dos meses.',
      respuesta: 'Falta decir en qué formato.',
    },
  },
  {
    area: 'Operaciones',
    cargo: 'Líder de proyectos',
    ejemplo: 'Dele el acta de la reunión y pídale una tabla con tarea, responsable y fecha.',
    actividad: {
      tipo: 'ejercicio',
      pasos: [
        { texto: 'Adjunte el acta', hecho: true },
        { texto: 'Pida la tabla', hecho: true },
        { texto: 'Compárela con el acta', hecho: false },
      ],
    },
  },
]

/** Qué pasa en la plataforma antes, durante y después de las sesiones. */
export const MOMENTOS = [
  {
    titulo: 'Antes, una encuesta',
    texto:
      'En 15\u00a0minutos, cada persona indica su área, su cargo, las tareas que repite y cuánto ha usado la IA. De ahí salen los ejemplos y los ejercicios.',
  },
  {
    titulo: 'En la sesión, actividades',
    texto:
      'Se entra con un código QR, sin instalar nada y sin contraseña. Cada persona vota, sigue los ejercicios y envía preguntas, y la IA revisa lo que escribe.',
  },
  {
    titulo: 'Después, material y constancia',
    texto:
      'Las guías y las instrucciones de cada área siguen en la plataforma 3\u00a0meses después de la última sesión. Cada persona recibe una constancia de asistencia.',
  },
]

// ── El programa ──────────────────────────────────────────────────────────────

export const HORAS_SESION = 3

export interface Sesion {
  /** Cada tema es un bloque de color; dos temas parten la sesión por la mitad. */
  bloques: { tema: Tema; puntos: string[] }[]
  /** Con qué queda cada persona al terminar la sesión. */
  cierre: string
}

/** El programa principal, el de 3 sesiones. */
export const PROGRAMA: Sesion[] = [
  {
    bloques: [
      {
        tema: 'fundamentos',
        puntos: [
          'Cómo funciona la IA, dónde ahorra tiempo y dónde falla',
          'Cómo pedirle bien y cómo revisar lo que entrega',
          'Qué datos se pueden compartir, según la Ley 1581 de 2012',
        ],
      },
    ],
    cierre: 'Cada persona resuelve con IA una tarea real de su cargo.',
  },
  {
    bloques: [
      {
        tema: 'herramientas',
        puntos: [
          'Configurar Claude y elegir el modelo para cada tarea',
          'Skills y plugins: instrucciones guardadas que se reutilizan',
          'Conectores con el correo y los archivos, y tareas programadas',
        ],
      },
    ],
    cierre: 'Cada persona crea una skill para un trabajo que repite.',
  },
  {
    bloques: [
      {
        tema: 'entregables',
        puntos: [
          'Un método para ir del encargo al entregable terminado',
          'Claude en el navegador, para portales y formularios',
        ],
      },
      {
        tema: 'agentes',
        puntos: ['Qué es un agente y cómo se arma, con demostración en vivo'],
      },
    ],
    cierre: 'Cada persona termina y revisa un entregable real.',
  },
]

/**
 * Resultados por área. La propuesta es genérica, así que son cuatro áreas que
 * casi toda empresa tiene; la página aclara que las definitivas salen de la
 * encuesta.
 */
export const AREAS = [
  {
    nombre: 'Ventas',
    podra: 'Preparar propuestas y correos de seguimiento',
    demuestra: 'Una propuesta para un cliente real',
  },
  {
    nombre: 'Finanzas',
    podra: 'Explicar variaciones y armar el informe del mes',
    demuestra: 'El informe de un mes real',
  },
  {
    nombre: 'Operaciones',
    podra: 'Sacar tareas y plazos de un documento largo',
    demuestra: 'La tabla de un documento real',
  },
  {
    nombre: 'Gerencia',
    podra: 'Comparar alternativas y fijar las reglas de uso',
    demuestra: 'Una recomendación con sus fuentes',
  },
]

// ── Opciones y valores ───────────────────────────────────────────────────────

/** La modalidad virtual cuesta 10 % menos que la presencial. */
const FACTOR_VIRTUAL = 0.9

interface OpcionBase {
  /** Los temas de cada sesión, en orden: de aquí sale la franja de colores. */
  sesiones: Tema[][]
  descripcion: string
  /** Valor total para el equipo, en pesos. */
  presencial: number
  principal?: boolean
}

const OPCIONES_BASE: OpcionBase[] = [
  {
    sesiones: [['fundamentos'], ['herramientas', 'entregables']],
    descripcion: 'Lo esencial, con un entregable. Sin navegador ni agentes.',
    presencial: 800_000,
  },
  {
    sesiones: PROGRAMA.map((s) => s.bloques.map((b) => b.tema)),
    descripcion: 'El programa completo de esta propuesta.',
    presencial: 1_100_000,
    principal: true,
  },
  {
    sesiones: [['fundamentos'], ['herramientas'], ['entregables'], ['agentes']],
    descripcion: 'Más práctica en cada tema. Cada área arma su propio agente.',
    presencial: 1_400_000,
  },
]

export const OPCIONES = OPCIONES_BASE.map((o) => ({
  ...o,
  horas: o.sesiones.length * HORAS_SESION,
  virtual: Math.round(o.presencial * FACTOR_VIRTUAL),
}))

const PESOS = new Intl.NumberFormat('es-CO', { maximumFractionDigits: 0 })

/** "$1.100.000", sin el "COP": la tabla ya dice que son pesos colombianos. */
export const pesos = (valor: number): string => `$${PESOS.format(valor)}`
