// Lo que comparten los archivos de la ayuda del panel. Módulo puro.

import type { Paso, Pista, Recorrido, RolAyuda, Zona } from '../tipos'

/** Mike con su sesión. La demo tiene lo suyo en `demo.ts`. */
export const ADMIN = ['admin'] as const
/** Cotiza también se abre con el PIN, sin el resto del panel. */
export const COTIZA = ['admin', 'pin'] as const

type Resto = Partial<Omit<Paso, 'pagina' | 'objetivo' | 'titulo' | 'texto' | 'escena'>>

/** Un paso en `pagina`. Con argumentos y no como objeto: son más de cien. */
export const enPagina =
  (pagina: string, base: Resto = {}) =>
  (objetivo: string, titulo: string, texto: string, escena: Paso['escena'], resto: Resto = {}): Paso => ({ pagina, objetivo, titulo, texto, escena, ...base, ...resto })

export const recorrido = (
  id: string,
  titulo: string,
  resumen: string,
  pasos: readonly Paso[],
  resto: Partial<Omit<Recorrido, 'id' | 'titulo' | 'resumen' | 'pasos'>> = {}
): Recorrido => ({ id, titulo, resumen, roles: ADMIN, pasos, ...resto })

export const zona = (pagina: string, selector: string, titulo: string, texto: string, roles?: readonly RolAyuda[]): Zona => ({
  pagina,
  selector,
  titulo,
  texto,
  ...(roles && { roles }),
})

export type Pistas = Readonly<Record<string, Pista>>

export const conTema = (tema: string, rs: readonly Recorrido[]): Recorrido[] => rs.map((r) => ({ ...r, tema }))

/** Ventanas hechas con `<div>`, con el botón que cierra cada una. */
export const CAPAS_PANEL = {
  'cl-overlay': '#cl-close',
  'int-overlay': '#int-close',
  'cost-overlay': '#cost-close',
  'reveal-overlay': '#reveal-close',
  'fijo-overlay': '[data-close="fijo"]',
  'gasto-overlay': '[data-close="gasto"]',
}
