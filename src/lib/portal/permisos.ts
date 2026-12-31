// Qué puede hacer cada rol del portal, en un solo lugar: lo leen el menú, el
// botón de pagar y el dibujo de roles de la ayuda.
//
// Esto NO es el control de acceso. Lo que impide de verdad es `requireRole` en
// cada endpoint; tests/portal-permisos.test.ts comprueba que esta tabla diga lo
// mismo que ellos, para que la ayuda no prometa una puerta que está cerrada.
//
// Módulo puro: también corre en el navegador.

export type RolPortal = 'owner' | 'member' | 'billing'

export type AreaPortal = 'proyecto' | 'facturas' | 'pagar' | 'mensajes' | 'documentos' | 'equipo'

export const ROLES_PORTAL: readonly RolPortal[] = ['owner', 'member', 'billing']

export const PERMISOS: Readonly<Record<AreaPortal, readonly RolPortal[]>> = {
  proyecto: ROLES_PORTAL,
  facturas: ROLES_PORTAL,
  // `member` ve la factura pero no la paga.
  pagar: ['owner', 'billing'],
  // Quien lleva la contabilidad de la empresa cliente no tiene por qué leer las
  // conversaciones técnicas ni los entregables.
  mensajes: ['owner', 'member'],
  documentos: ['owner', 'member'],
  equipo: ['owner'],
}

export const puede = (rol: RolPortal, area: AreaPortal): boolean => PERMISOS[area].includes(rol)

export const NOMBRE_ROL: Readonly<Record<RolPortal, string>> = {
  owner: 'Administrador',
  member: 'Miembro',
  billing: 'Facturación',
}
