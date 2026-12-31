// Vocabulario de los vencimientos. Módulo PURO: lo comparten el chequeo diario,
// la página y el simulador del navegador, que tienen que opinar igual.

export const TIPOS = ['dominio', 'certificado', 'sitio', 'servicio', 'llave', 'cobro', 'hito', 'seguimiento'] as const
export type Tipo = (typeof TIPOS)[number]

/**
 * En inglés porque son los valores que ya están guardados en `app_settings`
 * como último aviso enviado: renombrarlos repetiría todos los avisos.
 */
export type Estado = 'overdue' | 'critical' | 'soon' | 'ok'

export type Ciclo = 'monthly' | 'quarterly' | 'annual' | 'one_time' | 'usage' | 'free'

export type Vencimiento = {
  /** `tipo:id`, única en la página. */
  clave: string
  tipo: Tipo
  id: number
  nombre: string
  /** Clave del carril (proyecto, sitio o cuenta) donde se dibuja. */
  carril: string
  /** Milisegundos, o null si no hay fecha que contar. */
  vence: number | null
  /** Se renueva sin que nadie haga nada, si el cobro pasa. */
  auto: boolean
  ciclo?: Ciclo | null
  /** Solo sitios: su problema no es una fecha, es que ahora mismo no responde bien. */
  salud?: 'caido' | 'lento'
  /** Desde cuándo: inicio de la caída, o día en que se envió la cuenta. */
  desde?: number | null
  /** La cuenta no tiene fecha límite: `vence` se calcula con un plazo desde que se envió. */
  supuesta?: boolean
  /** Clave en `app_settings` donde queda el último aviso. null: no avisa al celular. */
  marca: string | null
  /** Este aviso lo manda otra tarea; el chequeo diario no debe repetirlo. */
  avisaAparte?: boolean
  /** Texto corto de contexto: monto, latencia, próximo paso acordado. */
  detalle?: string | null
  /** Dónde se renueva o quién tiene que pagar. */
  quien?: string | null
  /** Solo dominios: última vez que el registro confirmó la fecha. */
  comprobada?: number | null
  /** Solo dominios: la fecha que había antes de que el registro la corrigiera. */
  antes?: number | null
  /** Página del panel donde se atiende. Vacío: desde aquí no se puede abrir. */
  enlace: string
  /** Sitio que se puede abrir para comprobarlo. */
  sitio?: string | null
}

export type Carril = {
  clave: string
  titulo: string
  /** Qué agrupa: decide el texto de su ficha. */
  clase: 'proyecto' | 'sitio' | 'cobros' | 'cuenta'
  proyectoId: number | null
}

/** Último estado del que se avisó, por clave de `app_settings`. */
export type Marcas = Record<string, Estado>

export type Aviso = { v: Vencimiento; estado: Exclude<Estado, 'ok'>; dias: number }
