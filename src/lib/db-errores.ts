/**
 * Qué falló en la base, sin los datos de la consulta.
 *
 * Drizzle envuelve cada error en un `DrizzleQueryError` cuyo mensaje es la
 * consulta entera con sus parámetros ("Failed query: insert into clients...
 * params: ana@empresa.co, 900123456..."). Ese texto no puede llegar a un modelo
 * de IA, a una notificación push ni a los logs: es la ficha de un cliente. El
 * motivo de verdad (`SQLITE_CONSTRAINT: UNIQUE constraint failed:
 * projects.slug`) va en `cause`, y SQLite nombra ahí la columna, nunca el valor.
 */
export function causaSinDatos(err: unknown): string {
  let actual = err
  for (let i = 0; i < 5 && actual instanceof Error && actual.message.startsWith('Failed query'); i++) actual = actual.cause
  // Una consulta fallida sin causa no tiene nada seguro que contar.
  return actual instanceof Error && !actual.message.startsWith('Failed query') ? actual.message.slice(0, 200) : 'error de la base de datos'
}
