// La ayuda del panel. Lo que más cuida: que cada paso señale algo que existe, que
// la demo no mande a una puerta cerrada y que el PIN de Cotiza no enseñe el resto.
import { existsSync, globSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { AYUDA_ADMIN } from '../src/data/ayuda/admin'
import { CAPAS_PANEL } from '../src/data/ayuda/admin/comunes'
import { CONTEXTO_ADMIN, CONTEXTO_DEMO, CONTEXTO_PIN } from '../src/data/ayuda/admin/contexto'
import { AYUDA_COTIZA } from '../src/data/ayuda/admin/cotiza'
import { AYUDA_DEMO } from '../src/data/ayuda/admin/vitrina'
import { isDemoBlockedPath } from '../src/lib/demo'
import { casaRuta, recorridosPara } from '../src/lib/ayuda/logica'
import { NOMBRE_ROL } from '../src/lib/portal/permisos'
import { comprobarPistas, comprobarRecorrido, comprobarTextos, existe, leer, marcas, textosDe } from './ayuda-comun'

/** Lo que pinta cada pantalla además de su propio archivo. */
const PIEZAS: Readonly<Record<string, readonly string[]>> = {
  '/admin': ['src/components/admin/AsistenteCaja.astro'],
  '/admin/costs': ['src/components/admin/CostTable.astro'],
  '/admin/projects/[id]': ['src/components/admin/CostTable.astro'],
  '/admin/plano/[id]': ['src/components/plano/constructor.ts'],
  '/admin/cuentas-cobro': ['src/components/admin/CuentasCobroTabla.astro'],
}
const archivo = (pagina: string) => [`src/pages${pagina}.astro`, `src/pages${pagina}/index.astro`].find((f) => existsSync(f))
const fuente = (pagina: string) => {
  const f = archivo(pagina)
  expect(f, `no hay página ${pagina}`).toBeTruthy()
  return [f!, ...(PIEZAS[pagina] ?? [])].map(leer).join('\n')
}
const { recorridos, pistas, zonas } = AYUDA_ADMIN
const paginas = [...new Set([...recorridos, ...AYUDA_DEMO.recorridos].flatMap((r) => r.pasos.map((p) => p.pagina)))]

describe('selectores contra el código', () => {
  it.each([...recorridos, ...AYUDA_DEMO.recorridos].map((r) => [r.id, r] as const))('%s', (_, r) => comprobarRecorrido(r, fuente, CAPAS_PANEL))
  it('mapa', () => zonas.forEach((z) => existe(z.selector, fuente(z.pagina), z.titulo)))
  it('cada capa y su botón de cerrar están en alguna pantalla', () => {
    const todo = paginas.map(fuente).join('\n')
    for (const [id, cerrar] of Object.entries(CAPAS_PANEL)) {
      existe(`#${id}`, todo, id)
      existe(cerrar, todo, id)
    }
  })
})

describe('quién ve qué', () => {
  it('la demo nunca manda a una ruta que tiene vetada', () => {
    for (const r of AYUDA_DEMO.recorridos)
      for (const p of r.pasos) {
        expect(isDemoBlockedPath(p.pagina.replace('[id]', '1')), `${r.id}: ${p.pagina}`).toBe(false)
        expect(p.desde ? isDemoBlockedPath(p.desde) : false).toBe(false)
        // En la demo no se puede guardar: ningún paso pide tocar algo que lo haga.
        expect(p.avanza?.navega, `${r.id}: ${p.titulo}`).toBeFalsy()
      }
  })
  it('sus dos recorridos son de seis pasos', () => expect(AYUDA_DEMO.recorridos.map((r) => r.pasos.length)).toEqual([6, 6]))
  it('ninguna ficha de la demo ofrece un recorrido que ella no tiene', () => {
    const ids = AYUDA_DEMO.recorridos.map((r) => r.id)
    for (const p of Object.values(AYUDA_DEMO.pistas)) if (p.recorrido) expect(ids).toContain(p.recorrido)
  })
  it('con el PIN solo existe Cotiza, y ningún texto nombra el resto', () => {
    const deCotiza = (ruta: string) => casaRuta('/admin/cotiza', ruta) || casaRuta('/admin/cotiza/[id]', ruta)
    for (const r of AYUDA_COTIZA.recorridos) {
      expect(r.roles).toContain('pin')
      for (const p of r.pasos) expect(deCotiza(p.pagina), p.pagina).toBe(true)
    }
    for (const z of AYUDA_COTIZA.zonas) expect(deCotiza(z.pagina), z.pagina).toBe(true)
    expect(AYUDA_COTIZA.contacto('pin').href).toBe('/admin/cotiza')
    for (const t of textosDe(AYUDA_COTIZA)) expect(t, t).not.toMatch(/panel|\/admin|bóveda|portal|costos/i)
  })
  it('cada rol recibe los suyos', () => {
    expect(recorridosPara(recorridos, CONTEXTO_ADMIN)).toHaveLength(recorridos.length)
    expect(recorridosPara(AYUDA_COTIZA.recorridos, CONTEXTO_PIN)).toHaveLength(2)
    expect(recorridosPara(AYUDA_DEMO.recorridos, CONTEXTO_DEMO)).toHaveLength(2)
    expect(recorridosPara(recorridos, CONTEXTO_DEMO)).toHaveLength(0)
    expect(CONTEXTO_DEMO).toMatchObject({ soloLectura: true, efimero: true })
  })
})

describe('textos', () => {
  it('caben, en tuteo y sin rayas', () => [AYUDA_ADMIN, AYUDA_COTIZA, AYUDA_DEMO].forEach((a) => comprobarTextos(textosDe(a))))
  it('los roles del portal se llaman como en el portal', () => {
    const rol = recorridos.find((r) => r.id === 'admin-portal')!.pasos.find((p) => p.escena === 'roles')!
    for (const n of Object.values(NOMBRE_ROL)) expect(rol.texto).toContain(n)
  })
  it('lo que se toca y pide confirmación, se avisa', () => {
    const avisa = (id: string, objetivo: string) => expect(recorridos.find((r) => r.id === id)!.pasos.find((p) => p.objetivo === objetivo)!.texto, id).toMatch(/confirmar/)
    avisa('admin-factura', '[data-ayuda="emitir"]')
    avisa('admin-cuenta-emitir', '#btn-issue')
    avisa('cotiza-asesoria', '#congelar')
  })
  it('lo que se dice de defensa es general: el sitio y su código son públicos', () => {
    for (const t of textosDe(AYUDA_ADMIN)) expect(t, t).not.toMatch(/honeypot|señuelo|tarpit|regex|umbral|\bwp-|\.env|SELECT /i)
  })
})

it('cada ficha se usa en alguna pantalla, y al revés', () => {
  const html = globSync(['src/pages/admin/**/*.astro', 'src/components/{admin,plano}/*.astro']).map(leer).join('\n')
  comprobarPistas(AYUDA_ADMIN, html, marcas(html, 'PistaAdmin'))
  for (const k of Object.keys(AYUDA_COTIZA.pistas)) expect(pistas).toHaveProperty(k)
})
