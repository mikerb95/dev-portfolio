// Traduce la sesión del portal al contexto de la ayuda guiada. Solo decide qué
// se ofrece; lo que impide hacer algo son los endpoints.
//
// Módulo puro.

import type { ContextoAyuda } from '../../data/ayuda/tipos'

export function contextoPortal(l: Pick<App.Locals, 'portal' | 'portalDemo' | 'portalRespaldo'>): ContextoAyuda {
  const { user, impersonatedBy } = l.portal!
  const demo = l.portalDemo === true || l.portalRespaldo === true
  const prestada = demo || impersonatedBy !== null
  return {
    superficie: 'portal',
    idioma: 'es',
    // Al mirar como cliente, el avance no puede quedar a nombre del cliente.
    usuario: demo ? 'demo' : impersonatedBy !== null ? 'vista' : String(user.id),
    rol: user.role,
    soloLectura: prestada,
    efimero: prestada,
  }
}

/** Las pantallas sin sesión (invitación, recuperar contraseña): solo fichas. */
export const CONTEXTO_ACCESO: ContextoAyuda = {
  superficie: 'portal',
  idioma: 'es',
  usuario: 'acceso',
  rol: 'member',
  soloLectura: true,
  efimero: true,
  soloPistas: true,
}
