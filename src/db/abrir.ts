import { createClient, type Client, type TransactionMode } from '@libsql/client'

/** Corta a propósito: mientras espera, el proceso entero está detenido. */
export const ESPERA_ARCHIVO_MS = 1000

/**
 * Abre una base libSQL.
 *
 * Turso y sqld ponen las escrituras en fila. Un archivo no: si otro proceso está
 * escribiendo, SQLite responde "database is locked" en el acto. En los e2e el
 * servidor y las pruebas comparten archivo, así que eso salía a ratos como un
 * error del sitio (un 503 al aprobar una cuenta de cobro) que en producción no
 * puede pasar. En archivo, la conexión espera su turno.
 */
export function abrir(url: string, authToken?: string): Client {
  const cliente = createClient({ url, authToken })
  if (!url.startsWith('file:')) return cliente

  const esperarTurno = () => cliente.execute(`PRAGMA busy_timeout = ${ESPERA_ARCHIVO_MS}`)
  void esperarTurno()

  // Al abrir una transacción, el cliente le cede su conexión y estrena otra, que
  // nacería sin la espera: bastaba una para perderla por el resto del proceso.
  const transaccion = cliente.transaction.bind(cliente)
  cliente.transaction = async (modo?: TransactionMode) => {
    const tx = await transaccion(modo)
    await esperarTurno()
    return tx
  }
  return cliente
}
