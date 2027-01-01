// Los explicadores de operación (disponibilidad, tiempos y tareas programadas),
// en una sola descarga aparte de las escenas. Van en los dos idiomas: salen en el
// panel y en las páginas públicas.

import css from '../../../styles/ayuda-sistema.css?inline'
import { ponerEstilos } from '../../ayuda/ui/estilos'
import { montarLatido } from './latido'
import { montarPercentil } from './percentil'
import { montarPresupuesto } from './presupuesto'
import { montarVitals } from './vitals'

ponerEstilos(css)

export const EXPLICADORES_SISTEMA = {
  presupuesto: montarPresupuesto,
  percentil: montarPercentil,
  vitals: montarVitals,
  latido: montarLatido,
}
