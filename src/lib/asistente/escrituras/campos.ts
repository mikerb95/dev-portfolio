// Datos que Mike escribe EN la tarjeta de aprobación y que la IA nunca ve.
//
// Existe por los datos personales de un cliente nuevo: el correo, el celular,
// el NIT y la dirección hacen falta para crear la ficha, pero no para que el
// modelo haga su trabajo. Viajan del navegador al servidor junto con el
// "Aprobar" y van directo a la base: no entran al historial que lee el modelo
// ni a `asistente_conversaciones`.
//
// Tres pasos: la escritura declara sus campos en la tarjeta (`preparar`), el
// navegador los pinta y devuelve lo escrito, y la escritura los revisa
// (`validarDatos`) ANTES de que la propuesta se dé por decidida. Nada aquí es
// propio de los clientes: cualquier escritura que necesite un dato que la IA no
// debe ver declara sus campos igual.
//
// Módulo puro: lo importan las escrituras (servidor) y el cliente del panel.

import { extraerDatosPersonales } from '../limpieza'

export type TipoCampo = 'texto' | 'correo' | 'telefono' | 'documento' | 'casilla'

export type CampoTarjeta = {
  id: string
  etiqueta: string
  tipo: TipoCampo
  /** Una línea debajo del campo: por qué vale la pena llenarlo. */
  ayuda?: string
  /** Solo casillas: cómo sale la primera vez. */
  marcada?: boolean
  /** Solo casillas: cómo se llama el botón de aprobar con ella marcada. */
  boton?: string
}

/** Lo que Mike escribió, por id de campo. */
export type DatosTarjeta = Record<string, string | boolean>

/** Qué está mal, por id de campo. Lo lee Mike en la tarjeta; nunca el modelo. */
export type ErroresTarjeta = Record<string, string>

const MAX_CAMPOS = 20
// Muy por encima de lo que acepta cualquier campo: recortar a la medida justa
// guardaría una dirección a medias sin avisar, y así la validación la rechaza.
const MAX_LARGO = 1_000

/** Reduce lo que llega del navegador a textos y casillas. Cualquier otra cosa se ignora. */
export function leerDatos(raw: unknown): DatosTarjeta {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {}
  const datos: DatosTarjeta = {}
  for (const [id, valor] of Object.entries(raw).slice(0, MAX_CAMPOS)) {
    if (typeof valor === 'boolean') datos[id] = valor
    else if (typeof valor === 'string') datos[id] = valor.trim().slice(0, MAX_LARGO)
  }
  return datos
}

export const hayErrores = (e: ErroresTarjeta | null | undefined): e is ErroresTarjeta => !!e && Object.keys(e).length > 0

/** Lo que se pudo tomar del chat, por tipo de campo. */
export type TomadoDelChat = Partial<Record<TipoCampo, string>>

const digitos = (s: string) => s.replace(/\D/g, '')

/** El valor si solo hay uno distinto; con dos no se adivina cuál es. */
function unico(valores: string[], clave: (v: string) => string): string | undefined {
  return new Set(valores.map(clave)).size === 1 ? valores[0] : undefined
}

/**
 * Lo que Mike ya pegó en el chat, para no hacérselo escribir dos veces. Eso sí
 * lo leyó la IA (el chat va entero); lo que se evita es pedírselo otra vez.
 * Corre en el navegador, con los mismos patrones con que se ocultan esos datos
 * en las consultas, y solo cuando hay un único candidato: con dos correos en la
 * conversación, acertar sería suerte. La tarjeta los marca como tomados de ahí
 * y Mike los confirma al aprobar.
 */
export function tomarDelChat(textos: readonly string[]): TomadoDelChat {
  const todos = textos.map(extraerDatosPersonales)
  const tomado: TomadoDelChat = {
    correo: unico(todos.flatMap((t) => t.correos), (v) => v.toLowerCase()),
    // El mismo celular con y sin indicativo es uno solo.
    telefono: unico(todos.flatMap((t) => t.telefonos), (v) => digitos(v).slice(-10)),
    documento: unico(todos.flatMap((t) => t.documentos), digitos),
  }
  return Object.fromEntries(Object.entries(tomado).filter(([, v]) => v !== undefined))
}
