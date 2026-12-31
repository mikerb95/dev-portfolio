// Los explicadores del laboratorio, en una sola descarga aparte de las escenas.

import css from '../../../styles/ayuda-lab.css?inline'
import { ponerEstilos } from '../../ayuda/ui/estilos'
import { montarCookies } from './cookies-huella'
import { montarFuentes } from './fuentes'
import { montarMultitud } from './multitud'
import { montarMutante } from './mutante'
import { montarOnda } from './onda-audio'
import { montarRepetido } from './repetido'
import { montarTrazo } from './trazo-canvas'

ponerEstilos(css)

export const EXPLICADORES_LAB = {
  multitud: montarMultitud,
  'trazo-canvas': montarTrazo,
  'onda-audio': montarOnda,
  fuentes: montarFuentes,
  'cookies-huella': montarCookies,
  mutante: montarMutante,
  repetido: montarRepetido,
}
