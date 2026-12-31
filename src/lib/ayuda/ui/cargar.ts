// Los textos de cada superficie, descargados solo cuando hacen falta. Un archivo
// por superficie: el portal nunca baja los del panel.
import type { AyudaSuperficie, Superficie } from '../../../data/ayuda/tipos'

const FUENTES: Record<Superficie, () => Promise<AyudaSuperficie>> = {
  portal: () => import('../../../data/ayuda/portal').then((m) => m.AYUDA_PORTAL),
}

const cache = new Map<Superficie, Promise<AyudaSuperficie>>()

export function cargarAyuda(s: Superficie): Promise<AyudaSuperficie> {
  let p = cache.get(s)
  if (!p) {
    p = FUENTES[s]()
    // Un fallo de red no puede quedar en caché: el siguiente intento prueba otra vez.
    p.catch(() => cache.delete(s))
    cache.set(s, p)
  }
  return p
}
