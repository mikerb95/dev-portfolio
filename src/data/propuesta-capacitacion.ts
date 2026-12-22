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
