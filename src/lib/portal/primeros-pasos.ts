// Lo que el servidor ya sabe de la lista de bienvenida del portal. Solo datos
// que existen: el resto de la lista lo marca el navegador con los recorridos
// que la persona terminó.

import { and, eq, ne } from 'drizzle-orm'
import { db } from '../../db'
import { clientUsers, portalMessages, portalThreads } from '../../db/schema'

export type DatosBienvenida = { mensaje: boolean; equipo: boolean }

/**
 * ¿Este usuario ya escribió? ¿La empresa ya invitó a alguien más? El `clientId`
 * va en las dos consultas aunque el id del usuario ya lo implique (regla del
 * portal: ninguna consulta sin él).
 *
 * Fail-open: es una tarjeta de bienvenida. Si la base falla, se ve sin marcar.
 */
export async function datosBienvenida(clientId: number, userId: number): Promise<DatosBienvenida> {
  try {
    const [mensaje, equipo] = await Promise.all([
      db
        .select({ id: portalMessages.id })
        .from(portalMessages)
        .innerJoin(portalThreads, eq(portalMessages.threadId, portalThreads.id))
        .where(and(eq(portalThreads.clientId, clientId), eq(portalMessages.authorUserId, userId)))
        .limit(1),
      db
        .select({ id: clientUsers.id })
        .from(clientUsers)
        .where(and(eq(clientUsers.clientId, clientId), ne(clientUsers.id, userId)))
        .limit(1),
    ])
    return { mensaje: mensaje.length > 0, equipo: equipo.length > 0 }
  } catch {
    return { mensaje: false, equipo: false }
  }
}
