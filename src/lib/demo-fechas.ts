// La demo del panel se siembra una vez y sus fechas envejecen: a los pocos días
// «últimas 24 horas» sale vacío y el recorrido guiado señala pantallas sin nada.
// Esto corre las fechas hacia adelante, en días completos para que cada cosa
// conserve su hora.
//
// Solo se llama dentro de `runInDemoContext`: la base que toca es la ficticia.

import { sql } from 'drizzle-orm'
import type { db as Base } from '../db'

const DIA = 86_400

/** Lo que cada pantalla de la demo compara con «hoy». `monitors` va de último: es la que dice cuánto se atrasó. */
const FECHAS: ReadonlyArray<readonly [tabla: string, columnas: readonly string[]]> = [
  ['monitor_checks', ['at']],
  ['monitor_incidents', ['started_at', 'resolved_at', 'created_at']],
  ['ci_runs', ['created_at']],
  ['security_events', ['at']],
  ['lab_experiments', ['ran_at']],
  ['interactions', ['occurred_at', 'due_date', 'created_at']],
  ['monitors', ['last_checked_at', 'ssl_expires_at']],
]

/** Días completos entre el último sondeo sembrado y ahora. */
export const diasDeAtraso = (ultimoSec: number | null | undefined, ahoraMs: number): number =>
  ultimoSec ? Math.max(0, Math.floor((ahoraMs / 1000 - ultimoSec) / DIA)) : 0

export async function adelantarFechas(base: Pick<typeof Base, 'all' | 'batch' | 'run'>, ahoraMs = Date.now()): Promise<number> {
  const [fila] = await base.all<{ ultimo: number | null }>(sql`select max(last_checked_at) as ultimo from monitors`)
  const dias = diasDeAtraso(fila?.ultimo, ahoraMs)
  if (dias === 0) return 0
  // Todo o nada: con la mitad de las tablas corridas, una caída quedaría fechada
  // antes que el incidente que la explica.
  const [primera, ...resto] = FECHAS.map(([tabla, columnas]) =>
    base.run(sql.raw(`update ${tabla} set ${columnas.map((c) => `${c} = ${c} + ${dias * DIA}`).join(', ')}`))
  )
  await base.batch([primera, ...resto])
  return dias
}
