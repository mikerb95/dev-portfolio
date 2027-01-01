// Lo que la ayuda sabe del panel, repartido según quién mira. Cada rol descarga lo
// suyo: la demo no baja los recorridos de Mike, ni el PIN de Cotiza los del panel.

import type { AyudaSuperficie } from '../tipos'
import { RECORRIDOS_CLIENTES } from './clientes'
import { CAPAS_PANEL, conTema } from './comunes'
import { RECORRIDOS_COTIZA } from './cotiza'
import { RECORRIDOS_DINERO } from './dinero'
import { RECORRIDOS_OPERACION } from './operacion'
import { PISTAS_PANEL } from './pistas'
import { ZONAS_PANEL } from './zonas'

export const AYUDA_ADMIN: AyudaSuperficie = {
  recorridos: [
    ...conTema('Clientes y proyectos', RECORRIDOS_CLIENTES),
    ...conTema('Cotiza', RECORRIDOS_COTIZA),
    ...conTema('Dinero', RECORRIDOS_DINERO),
    ...conTema('Operación', RECORRIDOS_OPERACION),
  ],
  pistas: PISTAS_PANEL,
  zonas: ZONAS_PANEL,
  resto: 'En otras pantallas',
  capas: CAPAS_PANEL,
  contacto: () => ({ texto: 'Búscalo en la wiki', href: '/admin/wiki' }),
}
