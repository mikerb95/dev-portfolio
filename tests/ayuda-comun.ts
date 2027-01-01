// Lo que comparten las pruebas de la ayuda: que cada selector exista en el código
// de su página, que el botón nombrado sea el que se lee y que los textos quepan.
// El portal y el laboratorio tienen las suyas, anteriores a este archivo.
import { readFileSync } from 'node:fs'
import { expect } from 'vitest'
import type { AyudaSuperficie, Paso, Recorrido } from '../src/data/ayuda/tipos'
import { etiquetaBoton } from '../src/lib/ayuda/logica'

export const leer = (f: string) => readFileSync(f, 'utf8')

export type Fuentes = Readonly<Record<string, readonly string[]>>

export const fuenteDe = (fuentes: Fuentes) => (pagina: string) => {
  expect(fuentes[pagina], `${pagina} no está en FUENTES`).toBeDefined()
  return fuentes[pagina].map(leer).join('\n')
}

/**
 * `data-tab="services"` puede estar escrito así, salir de una condición o venir de
 * una lista (`data-tab={t.key}`): en ese caso el valor tiene que estar entre
 * comillas en el mismo archivo.
 */
const tieneAtributo = (html: string, attr: string, valor: string) =>
  html.includes(`${attr}="${valor}"`) ||
  new RegExp(`${attr}=\\{[^}]*'${valor}'`).test(html) ||
  (new RegExp(`${attr}=(\\{[\\w.]+\\}|"\\$\\{)`).test(html) && html.includes(`'${valor}'`))

/** Cada parte de un selector tiene que aparecer, tal cual, en el código de su página. */
export function existe(selector: string, html: string, donde: string) {
  for (const s of selector.split(', ')) {
    const limpio = s.replace(/:not\([^)]*\)/g, '').replace(/ > \*$/, '')
    const id = limpio.match(/^#([\w-]+)$/)?.[1]
    const [, attr, valor] = limpio.match(/^\[(data-[\w-]+)(?:="([^"]+)")?\]$/) ?? []
    expect(id || attr, `${donde}: selector frágil: ${s}`).toBeTruthy()
    // Un valor puede venir de una expresión (`cond ? 'ajustable' : undefined`).
    if (id) expect(html.includes(`id="${id}"`) || html.includes(`id = '${id}'`), `${donde}: ${s}`).toBe(true)
    else if (valor) expect(tieneAtributo(html, attr, valor), `${donde}: ${s}`).toBe(true)
    else expect(html, `${donde}: ${s}`).toMatch(new RegExp(`${attr}[=\\s>\`$]`))
  }
}

/** El panel de un paso existe: ventana, capa, pestaña o formulario en la página. */
const existePanel = (id: string, html: string, donde: string) => expect(html, donde).toMatch(new RegExp(`<(dialog|div|form|section)[^>]*\\bid="${id}"`))

export function comprobarRecorrido(r: Recorrido, fuente: (pagina: string) => string, capas: AyudaSuperficie['capas'] = {}) {
  if (r.si) existe(r.si, r.pasos.map((p) => fuente(p.pagina)).join('\n'), r.id)
  expect(r.pasos.length, r.id).toBeGreaterThanOrEqual(3)
  expect(r.pasos.length, r.id).toBeLessThanOrEqual(8)
  r.pasos.forEach((p, i) => {
    const donde = `${r.id} paso ${i}`
    const html = fuente(p.pagina)
    if (p.objetivo) existe(p.objetivo, html, donde)
    if (p.avanza) existe(p.avanza.selector, html, donde)
    if (p.abrir) existe(p.abrir, fuente(p.desde ?? p.pagina), donde)
    if (p.panel) {
      existePanel(p.panel, html, donde)
      // Una ventana hecha con `<div>` que no esté en `capas` se confundiría con un
      // formulario de la página, y la guía quedaría debajo de su velo.
      if (new RegExp(`id="${p.panel}"[^>]*class="[^"]*fixed inset-0`).test(html)) expect(Object.keys(capas), donde).toContain(p.panel)
      expect(p.abrir, `${donde}: no dice cómo abrir el panel`).toBeTruthy()
    }
    // A un detalle se entra desde su lista. Las de cliente se abren con un enlace.
    if (p.pagina.includes('[') && !r.si) expect([p.desde, p.comoLlegar].every(Boolean), donde).toBe(true)
    if (p.escribe) expect(p.enLectura, donde).toBeTruthy()
    comprobarBoton(p, html, donde)
  })
}

export function comprobarBoton(p: Paso, html: string, donde: string) {
  const b = etiquetaBoton(p.texto)
  if (b) expect(html, `${donde}: no hay ningún «${b}»`).toContain(b)
}

/** Todas las cadenas de una estructura, con las funciones ya resueltas. */
export const cadenas = (v: unknown): string[] =>
  typeof v === 'string' ? [v] : typeof v === 'function' ? [String(v(1234, 5678) ?? '')] : v && typeof v === 'object' ? Object.values(v).flatMap(cadenas) : []

/** Los textos que lee una persona, sin ids ni selectores. */
export const textosDe = (a: AyudaSuperficie): string[] =>
  [
    a.resto,
    ...a.recorridos.flatMap((r) => [r.titulo, r.resumen, r.corta?.texto, r.corta?.boton, ...r.pasos.flatMap((p) => [p.titulo, p.texto, p.enLectura, p.siNoHay, p.comoLlegar, p.mientras, p.ejemplo])]),
    ...Object.values(a.pistas).flatMap((p) => [p.titulo, p.que, p.hacer]),
    ...a.zonas.flatMap((z) => [z.titulo, z.texto]),
  ].filter((t): t is string => !!t)

export function comprobarTextos(textos: readonly string[], idioma: 'es' | 'en' = 'es') {
  for (const t of textos) {
    expect(t.length, t).toBeLessThanOrEqual(165)
    expect(t, t).not.toMatch(/[\u2013\u2014]|undefined|NaN/)
    if (idioma === 'es') expect(t, t).not.toMatch(/(?<!\p{L})(vos|podés|tenés|querés|sabés|tocá|escribí|elegí|mirá|usted|ustedes)(?!\p{L})/iu)
  }
}

export const marcas = (html: string, componente: string) => [...html.matchAll(new RegExp(`<${componente} id="([\\w-]+)"`, 'g'))].map((m) => m[1])

/** Ficha sin usar o marca sin ficha: las dos son un error. */
export function comprobarPistas(a: AyudaSuperficie, html: string, usadas: readonly string[], donde = '') {
  expect([...new Set(usadas)].sort(), donde).toEqual(Object.keys(a.pistas).sort())
  const ids = a.recorridos.map((r) => r.id)
  expect(new Set(ids).size).toBe(ids.length)
  for (const [k, p] of Object.entries(a.pistas)) {
    for (const s of [p.lee, p.resalta]) if (s) existe(s, html, k)
    if (p.recorrido) expect(ids, k).toContain(p.recorrido)
    expect(p.aqui?.({}) ?? null, k).toBeNull()
  }
}
