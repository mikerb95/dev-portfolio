// La ayuda de las páginas públicas en dos idiomas: que cada término y cada zona
// existan en su página, que el inglés diga lo mismo, y que los dibujos calculen con
// las funciones del sitio y no con números puestos a mano.
import { readdirSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { ayudaPublico, CAPAS_ARQUITECTURA, contextoPublico, pistasPublico, tiempo } from '../src/data/ayuda/publico'
import { PUBLICO_EN } from '../src/data/ayuda/publico-en'
import { PUBLICO_ES } from '../src/data/ayuda/publico-es'
import en from '../src/i18n/en'
import es from '../src/i18n/es'
import { TRANSLATED_ROUTES } from '../src/i18n/routing'
import { calcular, BRUTO_EJEMPLO, CONFIG_EJEMPLO } from '../src/lib/motion/ayuda/retencion'
import { COSTOS_EJEMPLO, INGRESO_EJEMPLO, mensualUSD, totalUSD } from '../src/lib/motion/ayuda/margen'
import { CAIDAS, DIAS, estado, OBJETIVO } from '../src/lib/motion/ayuda/presupuesto'
import { espera, VISITAS } from '../src/lib/motion/ayuda/percentil'
import { INSTANTES, limite } from '../src/lib/motion/ayuda/vitals'
import { CADENCIAS, perdidos } from '../src/lib/motion/ayuda/latido'
import { comprobarPistas, comprobarTextos, existe, fuenteDe, leer, marcas, textosDe, type Fuentes } from './ayuda-comun'

const C = 'src/components/'
const FUENTES: Fuentes = {
  '/engineering': ['src/pages/engineering.astro', `${C}engineering/InstrumentoVisita.astro`],
  '/status': ['src/pages/status.astro'],
  '/security': ['src/pages/security.astro', `${C}security/FiltroCapas.astro`],
  '/architecture': ['src/pages/architecture.astro'],
  '/automatizaciones': ['src/pages/automatizaciones.astro'],
  '/log': ['src/pages/log.astro', `${C}log/RelojSesiones.astro`, `${C}log/BitacoraCommits.astro`],
}
/** Sin mapa: solo términos que se explican. */
const SUELTAS = ['certifications', 'changelog', 'demo', 'login', 'capacitacion/acceso'].map((p) => `src/pages/${p}.astro`)

const fuente = fuenteDe(FUENTES)
const ES = ayudaPublico(PUBLICO_ES)
const EN = ayudaPublico(PUBLICO_EN)
const html = [...Object.keys(FUENTES).map(fuente), ...SUELTAS.map(leer)].join('\n')

describe('selectores contra el código', () => {
  it('mapa: cada zona está en su página, y ninguna marca queda sin zona', () => {
    for (const z of ES.zonas) existe(z.selector, fuente(z.pagina), `${z.pagina} ${z.titulo}`)
    for (const pagina of Object.keys(FUENTES)) {
      const puestas = [...fuente(pagina).matchAll(/data-ayuda=(?:"([\w-]+)"|\{[^}]*'([\w-]+)')/g)].map((m) => m[1] ?? m[2])
      expect(puestas.sort(), pagina).toEqual(ES.zonas.filter((z) => z.pagina === pagina).map((z) => z.selector.slice(13, -2)).sort())
    }
  })
  it('términos: ninguno huérfano, ninguna marca sin texto', () => {
    // Las capas de la arquitectura se marcan en un bucle, con la lista como fuente.
    expect(fuente('/architecture')).toContain('<PistaPublica id={CAPAS_ARQUITECTURA[i]}>')
    comprobarPistas(ES, html, [...marcas(html, 'PistaPublica'), ...CAPAS_ARQUITECTURA])
  })
  it('cada página con mapa tiene su botón; las demás solo cargan las fichas', () => {
    for (const p of Object.keys(FUENTES)) expect(fuente(p), p).toMatch(/<AyudaPublica contexto=\{contextoPublico\(locale\)\} mapa/)
    for (const f of SUELTAS) {
      expect(leer(f), f).toMatch(/<AyudaRaiz contexto=\{contextoPublico\([^}]*, true\)\}/)
      expect(leer(f), f).not.toContain('<AyudaPublica')
    }
    expect(contextoPublico('es').soloPistas).toBeUndefined()
  })
  it('las seis capas van en el orden de la página, en los dos idiomas', () => {
    for (const [dic, t] of [[es, PUBLICO_ES], [en, PUBLICO_EN]] as const) {
      const tags = [...JSON.stringify(dic).matchAll(/"tag":"([^"]+)"/g)].map((m) => m[1])
      const mias = CAPAS_ARQUITECTURA.map((c) => t.pistas[c].titulo)
      expect(tags.join('|')).toContain(mias.join('|'))
    }
  })
})

describe('los dos idiomas', () => {
  it('toda página con ayuda en inglés existe en inglés', () => {
    for (const p of Object.keys(FUENTES)) expect(TRANSLATED_ROUTES, p).toContain(p)
  })
  it('dicen lo mismo, y ninguno quedó sin traducir', () => {
    expect(Object.keys(EN.pistas)).toEqual(Object.keys(ES.pistas))
    expect(EN.zonas.map((z) => z.selector)).toEqual(ES.zonas.map((z) => z.selector))
    for (const [k, p] of Object.entries(EN.pistas)) expect(p.que, k).not.toBe(ES.pistas[k].que)
    for (const [i, z] of EN.zonas.entries()) expect(z.texto, z.titulo).not.toBe(ES.zonas[i].texto)
  })
  it('caben, sin rayas ni voseo', () => {
    comprobarTextos(textosDe(ES))
    comprobarTextos(textosDe(EN), 'en')
    for (const t of textosDe(EN)) expect(t, t).not.toMatch(/[¿¡ñ]|\b(que|para|cada)\b/)
  })
})

describe('con el dato de la pantalla', () => {
  const aqui = (id: 'uptime' | 'presupuesto', d: Record<string, number>) => pistasPublico(PUBLICO_ES)[id].aqui!(d)
  it('dice cuánto tiempo fue, no solo el porcentaje', () => {
    expect(aqui('uptime', { pct: 99.9 })).toContain('43 min')
    expect(aqui('uptime', { pct: 100 })).toContain('0 min')
    expect(aqui('presupuesto', { min: 216 })).toContain('3 h 36 min')
    expect(aqui('presupuesto', { min: 0 })).toBe(PUBLICO_ES.presupuestoAgotado)
    expect(aqui('presupuesto', { min: -5 })).toBe(PUBLICO_ES.presupuestoAgotado)
  })
  it('el tiempo se lee como lo diría una persona', () => {
    expect([0, 0.4, 5, 60, 61, 1440].map(tiempo)).toEqual(['0 min', '< 1 min', '5 min', '1 h', '1 h 1 min', '24 h'])
  })
})

it('no sirve de manual: ni direcciones, ni rutas, ni nombres de reglas', () => {
  for (const t of [...textosDe(ES), ...textosDe(EN)]) {
    expect(t, t).not.toMatch(/\d{1,3}\.\d{1,3}\.\d{1,3}|\/api\/|\/admin|wp-|\.env|honeypot|regex|ALLOWED|SECRET/i)
  }
})

it('ningún `title` explica lo que ya explica una ficha', () => {
  // Quedan los que nombran un botón de ícono, completan un texto recortado o leen
  // un dato de una gráfica (docs/plan-ayuda-guiada.md, decisiones).
  const archivos = [...Object.values(FUENTES).flat(), ...SUELTAS, ...readdirSync('src/pages/docs').filter((f) => f.endsWith('.astro')).map((f) => `src/pages/docs/${f}`)]
  const titulos = archivos.flatMap((f) => [...leer(f).matchAll(/<(?:span|p|li|div|td|th|small|strong|b|i|em)\b[^>]*\stitle=.{0,60}/g)].map((m) => `${f}: ${m[0].replace(/\s+/g, ' ')}`))
  // La barra de cada día en `/engineering`: su dato, no una explicación.
  expect(titulos.filter((t) => !t.includes('title={r.titulo}'))).toEqual([])
})

describe('los dibujos calculan con las funciones del sitio', () => {
  it('presupuesto: cada caída gasta, y la última lo rompe', () => {
    const total = Math.round(DIAS * 1440 * (1 - OBJETIVO / 100))
    expect(estado([])).toMatchObject({ budgetMinutes: total, spentMinutes: 0 })
    const gasto = CAIDAS.map((_, i) => estado(CAIDAS.slice(0, i + 1)).spentMinutes)
    expect(gasto).toEqual([20, 65, 155])
    expect(gasto.at(-1)!).toBeLessThan(total)
    expect(estado([...CAIDAS, ...CAIDAS]).spentMinutes).toBeGreaterThan(total)
  })
  it('percentil: cien visitas, y tres de cada cuatro caben bajo el p75', () => {
    expect(VISITAS).toHaveLength(100)
    for (const p of [50, 75, 95]) expect(VISITAS.filter((v) => v <= espera(p)).length, `p${p}`).toBeGreaterThanOrEqual(p)
    expect(espera(95)).toBeGreaterThan(espera(75))
  })
  it('vitals: los límites son los del sitio, escritos en cada idioma', () => {
    expect(INSTANTES.map((m) => limite(m, 'es'))).toEqual(['2,5 s', '200 ms', '0,1'])
    expect(INSTANTES.map((m) => limite(m, 'en'))).toEqual(['2.5 s', '200 ms', '0.1'])
  })
  it('latido: tres silencios avisan, pero una tarea diaria no espera tres días', () => {
    expect(CADENCIAS.map(perdidos)).toEqual([3, 3, 1.5])
  })
  it('retención: sin marcar nada entra todo; marcando, entra menos y el bruto no cambia', () => {
    expect(calcular([])).toMatchObject({ totalCents: BRUTO_EJEMPLO, netCents: BRUTO_EJEMPLO })
    const ids = CONFIG_EJEMPLO.conceptos.map((c) => c.id)
    const todo = calcular(ids)
    expect(todo.totalCents).toBe(BRUTO_EJEMPLO)
    expect(todo.netCents).toBeLessThan(BRUTO_EJEMPLO)
    expect(calcular(ids.slice(0, 1)).netCents).toBeGreaterThan(todo.netCents)
  })
  it('margen: la suma de los costos convertidos es la del panel, y queda algo', () => {
    expect(COSTOS_EJEMPLO.map(mensualUSD)).toEqual([5, 20, 15])
    expect(totalUSD()).toBe(40)
    expect(totalUSD()).toBeLessThan(INGRESO_EJEMPLO)
  })
})
