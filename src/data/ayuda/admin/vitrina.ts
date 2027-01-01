// La ayuda de quien recorre la demo: sus dos recorridos, más las fichas y el mapa
// de las pantallas que sí puede abrir.

import type { AyudaSuperficie } from '../tipos'
import { CAPAS_PANEL } from './comunes'
import { RECORRIDOS_DEMO } from './demo'
import { PISTAS_PANEL } from './pistas'
import { ZONAS_PANEL } from './zonas'

const ids = new Set(RECORRIDOS_DEMO.map((r) => r.id))

export const AYUDA_DEMO: AyudaSuperficie = {
  recorridos: RECORRIDOS_DEMO,
  // Una ficha no puede ofrecer un recorrido que la demo no tiene.
  pistas: Object.fromEntries(Object.entries(PISTAS_PANEL).map(([k, p]) => [k, p.recorrido && !ids.has(p.recorrido) ? { ...p, recorrido: undefined } : p])),
  zonas: ZONAS_PANEL,
  resto: 'El otro recorrido',
  capas: CAPAS_PANEL,
  contacto: () => ({ texto: 'Escríbele a Mike', href: '/contact' }),
}
