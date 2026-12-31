// Los explicadores del laboratorio, en una sola descarga aparte de las escenas.

import css from '../../../styles/ayuda-lab.css?inline'
import type { Explicador } from '../../../data/ayuda/tipos'
import type { Locale } from '../../../i18n/config'
import { ponerEstilos } from '../../ayuda/ui/estilos'
import { montarCookies } from './cookies-huella'
import { montarFuentes } from './fuentes'
import { montarMultitud } from './multitud'
import { montarMutante } from './mutante'
import { montarOnda } from './onda-audio'
import { montarRepetido } from './repetido'
import { montarTrazo } from './trazo-canvas'

ponerEstilos(css)

export type ExplicadorLab = Exclude<Explicador, 'roles' | 'viaje-pago' | 'versiones'>

export const EXPLICADORES_LAB: Record<ExplicadorLab, (host: HTMLElement, idioma: Locale) => () => void> = {
  multitud: montarMultitud,
  'trazo-canvas': montarTrazo,
  'onda-audio': montarOnda,
  fuentes: montarFuentes,
  'cookies-huella': montarCookies,
  mutante: montarMutante,
  repetido: montarRepetido,
}
