// Ayuda de las páginas públicas que no tienen la suya: qué explica cada término y
// qué es cada parte. Sin recorridos: aquí nadie viene a hacer una tarea, viene a
// entender una cifra. Los textos van aparte, uno por idioma, como en el laboratorio.
//
// Cada selector se comprueba contra el código en tests/ayuda-publico.test.ts.

import type { AyudaSuperficie, ContextoAyuda, Datos, Pista, Zona } from './tipos'
import type { Locale } from '../../i18n/config'
import type { ClavePistaPublica, ClaveZonaPublica, TextosPublico } from './publico-es'

/** `soloPistas`: la página no tiene mapa, solo términos que se explican. */
export const contextoPublico = (idioma: Locale, soloPistas = false): ContextoAyuda => ({
  superficie: 'publico',
  idioma,
  usuario: 'visita',
  rol: 'visitante',
  soloLectura: false,
  efimero: false,
  ...(soloPistas && { soloPistas }),
})

const DIAS = 30
const num = (d: Datos, k: string): number | null => (typeof d[k] === 'number' && Number.isFinite(d[k]) ? (d[k] as number) : null)

/** «3 h 36 min». Igual en los dos idiomas. */
export const tiempo = (min: number): string => {
  const m = Math.round(min)
  if (m < 1) return min > 0 ? '< 1 min' : '0 min'
  const h = Math.floor(m / 60)
  return [h && `${h} h`, (m % 60 || !h) && `${m % 60} min`].filter(Boolean).join(' ')
}

/** Lo que cada término lleva además de su texto. */
const MAS = (t: TextosPublico): Partial<Record<ClavePistaPublica, Omit<Pista, 'titulo' | 'que'>>> => ({
  vitals: { explicador: 'vitals', resalta: '[data-ayuda="medidores"]' },
  p75: { explicador: 'percentil' },
  p95: { explicador: 'percentil' },
  uptime: { aqui: (d) => (num(d, 'pct') === null ? null : t.uptimeAqui(tiempo(((100 - num(d, 'pct')!) / 100) * DIAS * 1440))) },
  presupuesto: {
    explicador: 'presupuesto',
    aqui: (d) => (num(d, 'min') === null ? null : num(d, 'min')! > 0 ? t.presupuestoAqui(tiempo(num(d, 'min')!)) : t.presupuestoAgotado),
  },
  silencio: { explicador: 'latido' },
})

export const pistasPublico = (t: TextosPublico): Record<ClavePistaPublica, Pista> => {
  const mas = MAS(t)
  return Object.fromEntries(Object.entries(t.pistas).map(([id, p]) => [id, { ...p, ...mas[id as ClavePistaPublica] }])) as Record<ClavePistaPublica, Pista>
}

/** Las capas de `/architecture`, en el orden en que la página las pinta. */
export const CAPAS_ARQUITECTURA = ['capa-cliente', 'capa-borde', 'capa-puerta', 'capa-aplicacion', 'capa-datos', 'capa-segundo-plano'] as const satisfies readonly ClavePistaPublica[]

const PAGINAS: Record<string, readonly ClaveZonaPublica[]> = {
  '/engineering': ['instrumento', 'medidores', 'pipeline', 'disponibilidad'],
  '/status': ['general', 'servicio', 'incidentes', 'metodo'],
  '/security': ['filtro', 'cifras', 'capas', 'hallazgos', 'controles'],
  '/architecture': ['trazador', 'piezas', 'decisiones', 'limites'],
  '/automatizaciones': ['partitura', 'disparadores', 'tareas', 'automatismos'],
  '/log': ['reloj', 'bitacora'],
}

export const zonasPublico = (t: TextosPublico): Zona[] =>
  Object.entries(PAGINAS).flatMap(([pagina, claves]) => claves.map((k) => ({ pagina, selector: `[data-ayuda="${k}"]`, ...t.zonas[k] })))

export const ayudaPublico = (t: TextosPublico): AyudaSuperficie => ({
  recorridos: [],
  pistas: pistasPublico(t),
  zonas: zonasPublico(t),
  resto: t.resto,
  contacto: () => ({ texto: t.contacto, href: '/contact' }),
})
