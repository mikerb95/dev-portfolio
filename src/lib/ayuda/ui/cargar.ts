// Los textos de cada superficie, descargados solo cuando hacen falta. Un archivo
// por superficie, y uno por idioma donde hay dos.
import type { AyudaSuperficie, ContextoAyuda, Superficie } from '../../../data/ayuda/tipos'
import type { Locale } from '../../../i18n/config'

const FUENTES: Record<Superficie, (idioma: Locale) => Promise<AyudaSuperficie>> = {
  portal: () => import('../../../data/ayuda/portal').then((m) => m.AYUDA_PORTAL),
  lab: async (idioma) => {
    const [{ ayudaLab }, textos] = await Promise.all([
      import('../../../data/ayuda/lab'),
      idioma === 'en' ? import('../../../data/ayuda/lab-en').then((m) => m.LAB_EN) : import('../../../data/ayuda/lab-es').then((m) => m.LAB_ES),
    ])
    return ayudaLab(textos)
  },
}

const cache = new Map<Superficie, Promise<AyudaSuperficie>>()

export function cargarAyuda({ superficie: s, idioma }: ContextoAyuda): Promise<AyudaSuperficie> {
  let p = cache.get(s)
  if (!p) {
    p = FUENTES[s](idioma)
    // Un fallo de red no puede quedar en caché: el siguiente intento prueba otra vez.
    p.catch(() => cache.delete(s))
    cache.set(s, p)
  }
  return p
}
