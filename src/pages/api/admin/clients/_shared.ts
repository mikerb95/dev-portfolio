// Lo que comparten los endpoints de clientes (el prefijo "_" excluye el archivo
// del routing). La validación vive en lib/clientes.ts, porque también la usa el
// asistente del panel; se reexporta para que los endpoints importen de un sitio.

export { validateClient, type ClientPayload } from '../../../../lib/clientes'

export const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } })
