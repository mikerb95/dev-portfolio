// La ayuda del laboratorio contra el código que señala, en los dos idiomas. Igual
// que en el portal: si alguien renombra un campo, esto falla antes de que un
// visitante vea un recorrido iluminando la nada.
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { ayudaLab, contextoLab } from '../src/data/ayuda/lab'
import { LAB_EN } from '../src/data/ayuda/lab-en'
import { LAB_ES } from '../src/data/ayuda/lab-es'
import en from '../src/i18n/en'
import es from '../src/i18n/es'
import { LOCALES } from '../src/i18n/config'
import { TRANSLATED_ROUTES } from '../src/i18n/routing'
import { limpiarDatos, marcaPista } from '../src/lib/ayuda/marca'
import { cifra, etiquetaBoton, pasoInicial, recorridosDeAqui, recorridosPara, resolverPaso, sugerido } from '../src/lib/ayuda/logica'
import { textosAyuda } from '../src/lib/ayuda/textos'
import { BITS_MAX } from '../src/lib/motion/fingerprint-sala'
import { dibujar } from '../src/lib/motion/ayuda/escenas'
import { CASOS, MUTANTES, ORIGINAL, cae } from '../src/lib/motion/ayuda/mutante'
import { muestra, resumen } from '../src/lib/motion/ayuda/onda-audio'
import { TEXTO_PRUEBA } from '../src/lib/motion/ayuda/fuentes'
import { PERSONAS, SENALES, bastan, quedan, seParece } from '../src/lib/motion/ayuda/senales'
import { COLS, FILAS, pixeles } from '../src/lib/motion/ayuda/trazo-canvas'

const P = 'src/pages/lab'
const FUENTES: Record<string, string[]> = {
  '/lab': [`${P}/index.astro`],
  '/lab/fingerprint': [`${P}/fingerprint/index.astro`, 'src/components/HuellaVisor.astro'],
  '/lab/fingerprint/[room]': [`${P}/fingerprint/[room]/index.astro`],
  '/lab/fingerprint/[room]/board': [`${P}/fingerprint/[room]/board.astro`],
  '/lab/site-check': [`${P}/site-check/index.astro`],
}
const leer = (f: string) => readFileSync(f, 'utf8')
const fuente = (pagina: string) => {
  expect(FUENTES[pagina], `${pagina} no está en FUENTES`).toBeDefined()
  return FUENTES[pagina].map(leer).join('\n')
}

/** Cada parte de un selector compuesto, como tiene que aparecer en el código. */
function existe(selector: string, html: string, donde: string) {
  for (const s of selector.split(', ')) {
    const limpio = s.replace(/:not\([^)]*\)/g, '').replace(/ > \*$/, '').replace(/\[aria-selected="true"\]$/, '')
    const id = limpio.match(/^#([\w-]+)$/)?.[1]
    const [, attr, valor] = limpio.match(/^\[(data-[\w-]+)(?:="([\w-]+)")?\]$/) ?? []
    const clase = limpio.match(/^\.([\w-]+)$/)?.[1]
    expect(id || attr || clase, `selector frágil: ${s}`).toBeTruthy()
    if (id) expect(html, donde).toContain(`id="${id}"`)
    else if (attr) expect(html, donde).toContain(valor ? `${attr}="${valor}"` : attr)
    else expect(html, donde).toMatch(new RegExp(`class="[^"]*\\b${clase}\\b`))
  }
}

const IDIOMAS = [
  { idioma: 'es' as const, textos: LAB_ES, dic: es },
  { idioma: 'en' as const, textos: LAB_EN, dic: en },
]
const ayuda = ayudaLab(LAB_ES)

describe('selectores contra el código', () => {
  it.each(ayuda.recorridos.map((r) => [r.id, r] as const))('%s', (_, r) => {
    r.pasos.forEach((p, i) => {
      const donde = `${r.id} paso ${i}`
      if (p.objetivo) existe(p.objetivo, fuente(p.pagina), donde)
      if (p.avanza) existe(p.avanza.selector, fuente(p.pagina), donde)
      if (p.abrir) existe(p.abrir, fuente(p.desde ?? p.pagina), donde)
      // A una sala no se puede llevar a nadie: hay que decirle cómo llegar.
      if (p.pagina.includes('[')) expect([p.desde, p.comoLlegar].every(Boolean), donde).toBe(true)
    })
    if (r.corta) existe(r.corta.si, fuente(r.pasos[r.pasos.length - 1].pagina), r.id)
    if (r.corta) expect(ayuda.recorridos.map((x) => x.id)).toContain(r.corta.recorrido)
  })

  it('mapa: todas las zonas existen en su página', () => {
    for (const z of ayuda.zonas) existe(z.selector, fuente(z.pagina), z.titulo)
    expect(new Set(ayuda.zonas.map((z) => z.pagina))).toEqual(new Set(Object.keys(FUENTES)))
  })

  it('cada página del laboratorio tiene su botón de ayuda, y existe en los dos idiomas', () => {
    for (const p of Object.keys(FUENTES)) {
      expect(fuente(p), p).toContain('<AyudaPublica')
      expect(TRANSLATED_ROUTES.some((r) => p === r || p.startsWith(`${r}/`)), p).toBe(true)
    }
  })

  it('las marcas de otras figuras no se confunden con un término', () => {
    // `/lab` tiene una pista de publicaciones que usa el mismo atributo.
    expect(leer('src/components/lab/PistaPipeline.astro')).toContain('data-pista')
    for (const f of ['lanzador', 'pistas']) expect(leer(`src/lib/ayuda/ui/${f}.ts`)).not.toContain("closest<HTMLElement>('[data-pista]')")
    expect(leer('src/lib/motion/lab.ts')).not.toMatch(/'\[data-pista\]/)
  })
})

describe('consentimiento', () => {
  it('ningún paso al que se llega creando una sala se abre solo', () => {
    for (const r of ayuda.recorridos) {
      for (const p of r.pasos) if (/#consent|#create-room|"acepto"|#accept/.test(p.abrir ?? '')) expect(p.aMano, `${r.id}: ${p.titulo}`).toBe(true)
    }
  })

  it('la ayuda no mide nada: ningún módulo suyo toca el recolector', () => {
    const propios = ['multitud', 'trazo-canvas', 'onda-audio', 'fuentes', 'cookies-huella', 'senales', 'lab'].map((f) => `src/lib/motion/ayuda/${f}.ts`)
    for (const f of [...propios, 'src/data/ayuda/lab.ts', 'src/lib/ayuda/ui/lanzador.ts']) {
      const codigo = leer(f).replace(/^\s*(\/\/|\*|\/\*).*$/gm, '')
      expect(codigo, f).not.toMatch(/fingerprint-client|AudioContext|getImageData|toDataURL|navigator\.|fetch\(/)
    }
  })

  it('el recorrido del celular no pide permiso por la persona', () => {
    const [primero] = ayuda.recorridos.find((r) => r.id === 'lab-celular')!.pasos
    expect(primero).toMatchObject({ objetivo: '#accept', avanza: { tipo: 'aparece', selector: '#result' } })
    expect(primero.abrir).toBeUndefined()
  })
})

describe('el recorrido entre dos pantallas', () => {
  const rs = recorridosPara(ayuda.recorridos, contextoLab('es'))
  const de = (id: string) => rs.find((r) => r.id === id)!
  const tablero = { pagina: '/lab/fingerprint/ab12cd34/board', panel: null }

  it('«Mide tu huella» empieza siempre por el principio y sigue solo en el tablero', () => {
    const r = de('lab-medir')
    expect(pasoInicial(r, tablero)).toBe(0)
    expect(resolverPaso(r, 2, tablero)).toBe(3)
  })

  it('cada pantalla ofrece lo suyo', () => {
    const en = (pagina: string) => recorridosDeAqui(rs, { pagina, panel: null }).map((r) => r.id)
    expect(en('/lab/fingerprint')).toEqual(['lab-medir'])
    expect(en('/lab/fingerprint/ab12cd34')).toEqual(['lab-celular'])
    expect(en(tablero.pagina)).toEqual(['lab-comparar'])
    expect(en('/lab/site-check')).toEqual(['lab-sitio'])
    expect(en('/lab')).toEqual([])
  })

  it('no sugiere en un aparato lo que se hace en el otro', () => {
    expect(sugerido(rs, ['lab-medir'], 'celular')?.id).toBe('lab-celular')
    expect(sugerido(rs, ['lab-medir'], 'computador')?.id).toBe('lab-comparar')
  })

  it('el contador se lee aunque lleve separadores', () => {
    expect(['0', ' 2 ', '1.024', '', null].map(cifra)).toEqual([0, 2, 1024, 0, 0])
  })
})

describe('pistas', () => {
  const html = Object.keys(FUENTES).map(fuente).join('\n')
  const claves = SENALES.map((s) => `senal-${s.clave}`)
  const pruebas = [...leer('src/lib/diagnostics.ts').matchAll(/^ {4}\{ id: '([\w-]+)', label/gm)].map((m) => `prueba-${m[1]}`)

  it('ninguna huérfana: toda ficha se usa y toda marca tiene ficha', () => {
    const directas = [...html.matchAll(/<PistaLab id="([\w-]+)"/g)].map((m) => m[1])
    const enLista = ['senal-canvas', 'senal-audio', 'senal-fonts', 'contexto', 'gestos', 'repetidos', 'desorden', 'montos']
    for (const id of enLista) expect(html).toContain(`'${id}'`)
    expect(html).toContain('marcaPista(`senal-${s.key}`')
    expect(html).toContain('marcaPista(`prueba-${r.id}`')
    expect(new Set([...directas, ...enLista, ...claves, ...pruebas])).toEqual(new Set(Object.keys(ayuda.pistas)))
  })

  it('las doce pruebas y sus nombres son los del analizador, en su orden', () => {
    expect(pruebas).toHaveLength(12)
    expect(Object.keys(LAB_ES.pistas.pruebas).map((k) => `prueba-${k}`)).toEqual(pruebas)
  })

  it('las señales tienen nombre, ficha y peso, los del recolector', () => {
    const real = [...leer('src/lib/fingerprint-client.ts').matchAll(/\{ key: '(\w+)'.*weight: (\d+) \}/g)].map((m) => [m[1], Number(m[2])])
    expect(real).toHaveLength(12)
    expect(Object.fromEntries(SENALES.map((s) => [s.clave, s.bits]))).toEqual(Object.fromEntries(real))
    expect(SENALES.reduce((a, s) => a + s.bits, 0)).toBe(BITS_MAX)
    for (const dic of [es, en]) expect(Object.keys(dic.fpRoom.signals).sort()).toEqual(SENALES.map((s) => s.clave).sort())
  })

  it('explican con el dato de la pantalla, y callan si no lo hay', () => {
    for (const { textos } of IDIOMAS) for (const [k, p] of Object.entries(ayudaLab(textos).pistas)) expect(p.aqui?.({}) ?? null, k).toBeNull()
    const { pistas } = ayuda
    expect(pistas['senal-canvas'].aqui!({ bits: 6 })).toContain('1 de cada 64')
    expect(pistas['senal-deviceMemory'].aqui!({ bits: 0 })).toContain('no la contó')
    expect(pistas['prueba-tls'].aqui!({ estado: 'fail' })).toContain('arreglarlo')
    expect(pistas['prueba-tls'].aqui!({ estado: 'constructor' })).not.toContain('undefined')
    expect(pistas.p95.aqui!({ ms: 1240 })).toContain('1,2 segundos')
    expect(pistas.mutacion.aqui!({ pct: 71.4 })).toContain('71')
  })

  it('las defensas se explican con el nombre de su pestaña', () => {
    for (const { textos, dic } of IDIOMAS) {
      const d = dic.fpBoard.motion.demo
      expect(Object.keys(textos.pistas.defensasAqui)).toEqual([d.sin, d.incognito, d.tor, d.firefox])
    }
  })

  it('lo que leen y resaltan existe', () => {
    for (const [k, p] of Object.entries(ayuda.pistas)) for (const s of [p.lee, p.resalta]) if (s) existe(s, html, k)
  })

  it('una marca hecha en el navegador escapa lo que viene de la red', () => {
    const m = marcaPista('prueba-"x', '<img src=x>', { estado: '"><script>', nada: null })
    expect(m).not.toMatch(/<img|<script|prueba-"x/)
    expect(m).toContain('class="pista pista-texto"')
    expect(limpiarDatos({ a: null, b: undefined })).toBeUndefined()
    expect(limpiarDatos({ a: 0 })).toBe('{"a":0}')
  })
})

describe('textos', () => {
  /** Todas las cadenas, con las funciones ya resueltas. */
  const cadenas = (v: unknown): string[] =>
    typeof v === 'string' ? [v] : typeof v === 'function' ? [String(v(1234, 5678))] : v && typeof v === 'object' ? Object.values(v).flatMap(cadenas) : []

  it.each(IDIOMAS)('$idioma: caben, sin rayas ni voseo', ({ idioma, textos }) => {
    for (const t of [...cadenas(textos), ...cadenas(textosAyuda(idioma))]) {
      expect(t.length, t).toBeLessThanOrEqual(165)
      expect(t, t).not.toMatch(/[\u2013\u2014]|undefined|NaN/)
      if (idioma === 'es') expect(t, t).not.toMatch(/\b(vos|podés|tenés|querés|tocá|escribí|elegí|mirá|usted|ustedes)\b/i)
    }
  })

  it('el inglés está traducido de verdad', () => {
    const iguales = cadenas(LAB_ES).filter((t, i) => t === cadenas(LAB_EN)[i])
    // Nombres propios y términos que no se traducen.
    expect(new Set(iguales)).toEqual(new Set(['robots.txt', 'sitemap.xml', 'Lighthouse', 'Mutation score']))
    expect(cadenas(LAB_EN).join(' ')).not.toMatch(/[áéíóúñ¿¡«»]/i)
  })

  it.each(IDIOMAS)('$idioma: el botón que se nombra es el que se lee en la página', ({ textos, dic }) => {
    const visibles = cadenas(dic.fingerprint).concat(cadenas(dic.fpRoom), cadenas(dic.siteCheck))
    const nombrados = ayudaLab(textos).recorridos.flatMap((r) => r.pasos.map((p) => etiquetaBoton(p.texto))).filter(Boolean)
    expect(nombrados).toHaveLength(3)
    for (const b of nombrados) expect(visibles, b).toContain(b)
  })

  it('en los dos idiomas hay los mismos recorridos y pistas', () => {
    const [a, b] = IDIOMAS.map(({ textos }) => ayudaLab(textos))
    expect(b.recorridos.map((r) => [r.id, r.pasos.length])).toEqual(a.recorridos.map((r) => [r.id, r.pasos.length]))
    expect(Object.keys(b.pistas)).toEqual(Object.keys(a.pistas))
    expect(LOCALES).toEqual(['es', 'en'])
  })

  it('no prometen de más: la rareza es una estimación y ninguna defensa es infalible', () => {
    expect(LAB_ES.pistas.rareza.que).toMatch(/estimación/)
    expect(LAB_ES.recorridos.celular.pasos[3].texto).toMatch(/estimación/)
    expect(LAB_ES.pistas.defensas.que).toMatch(/Ninguna es infalible/)
    expect(LAB_ES.recorridos.comparar.pasos[4].mientras).toMatch(/Safari.*Brave/)
  })
})

describe('explicadores', () => {
  it('multitud: cada señal, sola, deja exactamente 1.024 / 2^bits', () => {
    const yo = 191
    let desde = 0
    for (const { clave, bits } of SENALES) {
      let n = 0
      for (let i = 0; i < PERSONAS; i++) if (seParece(i, yo, desde, bits)) n++
      expect(n, clave).toBe(PERSONAS / 2 ** bits)
      expect(n).toBe(quedan(bits))
      desde += bits
    }
    // Acumuladas, la multitud solo baja, y al final queda uno.
    const quedanCon = (bits: number) => Array.from({ length: PERSONAS }, (_, i) => i).filter((i) => seParece(i, yo, 0, bits))
    expect(quedanCon(10)).toEqual([yo])
    expect(quedanCon(38)).toEqual([yo])
    expect(quedan(38)).toBe(1)
  })

  it('multitud: seis señales inocentes bastan, y con pocas no', () => {
    expect(bastan(SENALES.map((s) => s.bits))).toBe(6)
    expect(bastan([1, 2, 2])).toBeNull()
  })

  it('canvas: los dos equipos dibujan la misma letra, distinta en los bordes', () => {
    const [a, b] = [pixeles(0), pixeles(1)]
    expect(a).toHaveLength(COLS * FILAS)
    const distintos = a.filter((v, i) => v !== b[i]).length
    expect(distintos).toBeGreaterThan(20)
    expect(distintos).toBeLessThan(a.length / 2)
    // Que a simple vista sea la misma: la tinta total casi no cambia.
    const tinta = (p: number[]) => p.reduce((s, v) => s + v, 0)
    expect(Math.abs(tinta(a) - tinta(b)) / tinta(a)).toBeLessThan(0.12)
  })

  it('audio: indistinguibles al oído, distintas al sumarlas', () => {
    for (let t = 0; t <= 1; t += 0.01) expect(Math.abs(muestra(0, t) - muestra(1, t))).toBeLessThan(1e-4)
    expect(resumen(0).toFixed(5)).not.toBe(resumen(1).toFixed(5))
  })

  it('fuentes: usa el mismo texto que la medición de verdad', () => {
    expect(leer('src/lib/fingerprint-client.ts')).toContain(TEXTO_PRUEBA)
  })

  it('mutantes: sin la prueba del cero uno pasa; con ella caen todos', () => {
    const [cien, negativo, cero] = CASOS
    const caen = (casos: number[]) => MUTANTES.filter((m) => cae(m.regla, casos)).length
    expect([cien, negativo, cero].map(ORIGINAL)).toEqual([true, false, false])
    expect(caen([cien, negativo])).toBe(2)
    expect(caen([cien, negativo, cero])).toBe(3)
  })

  it('las escenas nuevas dibujan algo, ocultas al lector de pantalla', () => {
    for (const e of ['escanear', 'esperar', 'reconocer'] as const) {
      const svg = dibujar(e)
      expect(svg, e).toContain('aria-hidden="true"')
      expect(svg, e).not.toMatch(/undefined|NaN/)
    }
  })
})
