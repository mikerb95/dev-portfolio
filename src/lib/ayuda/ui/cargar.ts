// Los textos de cada superficie, descargados solo cuando hacen falta. Un archivo
// por superficie, y uno por idioma donde hay dos.
import type { AyudaSuperficie, ContextoAyuda, RolAyuda, Superficie } from '../../../data/ayuda/tipos'
import type { Locale } from '../../../i18n/config'

const FUENTES: Record<Superficie, (idioma: Locale, rol: RolAyuda) => Promise<AyudaSuperficie>> = {
  portal: () => import('../../../data/ayuda/portal').then((m) => m.AYUDA_PORTAL),
  lab: async (idioma) => {
    const [{ ayudaLab }, textos] = await Promise.all([
      import('../../../data/ayuda/lab'),
      idioma === 'en' ? import('../../../data/ayuda/lab-en').then((m) => m.LAB_EN) : import('../../../data/ayuda/lab-es').then((m) => m.LAB_ES),
    ])
    return ayudaLab(textos)
  },
  cliente: () => import('../../../data/ayuda/cliente').then((m) => m.AYUDA_CLIENTE),
  // El panel se reparte por rol: quien entró con el PIN o a la demo no descarga
  // los textos de lo que no puede abrir.
  admin: (_, rol) =>
    rol === 'pin'
      ? import('../../../data/ayuda/admin/cotiza').then((m) => m.AYUDA_COTIZA)
      : rol === 'demo'
        ? import('../../../data/ayuda/admin/vitrina').then((m) => m.AYUDA_DEMO)
        : import('../../../data/ayuda/admin').then((m) => m.AYUDA_ADMIN),
  publico: async (idioma) => {
    const [{ ayudaPublico }, textos] = await Promise.all([
      import('../../../data/ayuda/publico'),
      idioma === 'en' ? import('../../../data/ayuda/publico-en').then((m) => m.PUBLICO_EN) : import('../../../data/ayuda/publico-es').then((m) => m.PUBLICO_ES),
    ])
    return ayudaPublico(textos)
  },
  ep: () => import('../../../data/ayuda/ep').then((m) => m.AYUDA_EP),
}

const cache = new Map<Superficie, Promise<AyudaSuperficie>>()

export function cargarAyuda({ superficie: s, idioma, rol }: ContextoAyuda): Promise<AyudaSuperficie> {
  let p = cache.get(s)
  if (!p) {
    p = FUENTES[s](idioma, rol)
    // Un fallo de red no puede quedar en caché: el siguiente intento prueba otra vez.
    p.catch(() => cache.delete(s))
    cache.set(s, p)
  }
  return p
}
