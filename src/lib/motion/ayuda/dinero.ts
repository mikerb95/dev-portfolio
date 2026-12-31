// Los explicadores de propuestas, acuerdos y cuentas, en una sola descarga
// aparte de las escenas. Solo en español: las páginas donde salen no se traducen.

import css from '../../../styles/ayuda-dinero.css?inline'
import { ponerEstilos } from '../../ayuda/ui/estilos'
import { montarCono } from './cono'
import { montarCupos } from './cupos'
import { montarMargen } from './margen'
import { montarRetencion } from './retencion'

ponerEstilos(css)

export const EXPLICADORES_DINERO = {
  cono: montarCono,
  cupos: montarCupos,
  retencion: montarRetencion,
  margen: montarMargen,
}
