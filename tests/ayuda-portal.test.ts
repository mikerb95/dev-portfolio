// La ayuda señala cosas del código por id o `data-ayuda`. Si alguien renombra un
// campo, el recorrido se queda iluminando la nada delante de un cliente. Estos
// tests leen los archivos de cada página y fallan antes.
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { PISTAS_PORTAL } from '../src/data/ayuda/pistas-portal'
import { PRIMEROS_PASOS, RECORRIDOS_PORTAL, ZONAS_PORTAL } from '../src/data/ayuda/portal'
import type { Escena, RolAyuda } from '../src/data/ayuda/tipos'
import { etiquetaBoton, recorridosPara } from '../src/lib/ayuda/logica'
import { dibujar } from '../src/lib/motion/ayuda/escenas'
import { dibujarRoles } from '../src/lib/motion/ayuda/roles'
import { contextoPortal } from '../src/lib/portal/ayuda'
import { PERMISOS, ROLES_PORTAL } from '../src/lib/portal/permisos'

const P = 'src/pages/portal'
const LAYOUT = 'src/layouts/PortalLayout.astro'
/** De qué archivos sale cada página. Una página nueva en la ayuda entra aquí. */
const FUENTES: Record<string, string[]> = {
  '/portal': [`${P}/index.astro`, 'src/components/portal/HealthCard.astro', LAYOUT],
  '/portal/facturas': [`${P}/facturas/index.astro`, LAYOUT],
  '/portal/facturas/[id]': [`${P}/facturas/[id].astro`, LAYOUT],
  '/portal/mensajes': [`${P}/mensajes/index.astro`, LAYOUT],
  '/portal/mensajes/[id]': [`${P}/mensajes/[id].astro`, LAYOUT],
  '/portal/documentos': [`${P}/documentos.astro`, LAYOUT],
  '/portal/cuenta': [`${P}/cuenta.astro`, LAYOUT],
  '/portal/actividad': [`${P}/actividad.astro`, LAYOUT],
  '/portal/notificaciones': [`${P}/notificaciones.astro`, LAYOUT],
}
const ACCESO = [`${P}/olvide.astro`, `${P}/invitacion/[token].astro`, `${P}/restablecer/[token].astro`]

const leer = (f: string) => readFileSync(f, 'utf8')
const fuente = (pagina: string) => {
  expect(FUENTES[pagina], `${pagina} no está en FUENTES`).toBeDefined()
  return FUENTES[pagina].map(leer).join('\n')
}
/** El atributo que tiene que aparecer en el código para que el selector exista. */
const atributo = (s: string) => {
  const id = s.match(/^#([\w-]+)$/)
  const ay = s.match(/^\[data-(ayuda|live)="([\w-]+)"\]$/)
  expect(id || ay, `selector frágil: ${s}`).toBeTruthy()
  return id ? `id="${id[1]}"` : `data-${ay![1]}="${ay![2]}"`
}

describe('selectores contra el código', () => {
  for (const r of RECORRIDOS_PORTAL) {
    it(r.id, () => {
      r.pasos.forEach((p, i) => {
        const donde = `${r.id} paso ${i}`
        const html = fuente(p.pagina)
        if (p.objetivo) expect(html, donde).toContain(atributo(p.objetivo))
        if (p.avanza) expect(html, donde).toContain(atributo(p.avanza.selector))
        if (p.panel) expect(html, donde).toContain(`<dialog id="${p.panel}"`)
        if (p.abrir) expect(fuente(p.desde ?? p.pagina), donde).toContain(atributo(p.abrir))
        // Quien no esté en el lugar tiene que saber cómo llegar.
        if (p.panel) expect(p.abrir, donde).toBeTruthy()
        if (p.pagina.includes('[')) expect([p.desde, p.abrir, p.comoLlegar].every(Boolean), donde).toBe(true)
        // Lo que guarda algo tiene su versión para cuando no se puede guardar.
        if (p.escribe) expect(p.enLectura, donde).toBeTruthy()
      })
    })
  }

  it('mapa: todas las zonas existen en su página', () => {
    for (const z of ZONAS_PORTAL) expect(fuente(z.pagina), z.titulo).toContain(atributo(z.selector))
  })

  it('el botón que se nombra entre «» es el que se lee en la pantalla', () => {
    for (const r of RECORRIDOS_PORTAL) {
      for (const p of r.pasos) {
        const b = etiquetaBoton(p.texto)
        if (!b || !/^Toca «/.test(p.texto)) continue
        expect(fuente(p.pagina), `${r.id}: ${b}`).toContain(b)
      }
    }
  })
})

describe('pistas', () => {
  const usadas = [...new Set(Object.values(FUENTES).flat()), ...ACCESO].flatMap((f) => [...leer(f).matchAll(/<Pista id="([\w-]+)"/g)].map((m) => m[1]))

  it('ninguna huérfana: toda ficha se usa y toda marca tiene ficha', () => {
    expect([...new Set(usadas)].sort()).toEqual(Object.keys(PISTAS_PORTAL).sort())
  })

  it('lo que señalan existe', () => {
    const todo = Object.keys(FUENTES).map(fuente).join('\n')
    const ids = RECORRIDOS_PORTAL.map((r) => r.id)
    for (const [k, p] of Object.entries(PISTAS_PORTAL)) {
      if (p.resalta) expect(todo, k).toContain(atributo(p.resalta))
      if (p.lee) expect(todo, k).toContain(atributo(p.lee))
      if (p.recorrido) expect(ids, k).toContain(p.recorrido)
    }
  })

  it('explican con el dato de la pantalla, y callan si no lo hay', () => {
    const aqui = (id: string, d: Record<string, string | number>) => PISTAS_PORTAL[id].aqui!(d)
    expect(aqui('uptime', { pct: 100 })).toContain('todas las veces')
    // 0,1 % de 30 días son 43 minutos.
    expect(aqui('uptime', { pct: 99.9 })).toContain('unos 43 minutos')
    expect(aqui('uptime', { pct: 95 })).toContain('unas 36 horas')
    expect(aqui('avance', { texto: '2 de 4 hitos completados' })).toBe('En tu proyecto: 2 de 4 hitos completados.')
    expect(aqui('vencidas', { vencidas: 1 })).toContain('una')
    for (const [k, p] of Object.entries(PISTAS_PORTAL)) expect(p.aqui?.({}) ?? null, k).toBeNull()
  })
})

describe('quién ve qué', () => {
  const locals = (role: RolAyuda, extra = {}) =>
    ({ portal: { sessionId: 's', user: { id: 7, email: 'a@b.co', name: null, role }, client: { id: 1, name: 'x', company: null, logoUrl: null }, impersonatedBy: null }, ...extra }) as Parameters<typeof contextoPortal>[0]
  const ids = (rol: RolAyuda) => recorridosPara(RECORRIDOS_PORTAL, contextoPortal(locals(rol))).map((r) => r.id)

  it('cada rol recibe solo lo que puede hacer', () => {
    expect(ids('owner')).toEqual(RECORRIDOS_PORTAL.map((r) => r.id))
    expect(ids('member')).not.toContain('portal-pagar')
    expect(ids('member')).not.toContain('portal-invitar')
    expect(ids('billing')).toEqual(['portal-conocer', 'portal-pagar', 'portal-descargar', 'portal-avisos', 'portal-clave'])
  })

  it('ningún paso lleva a una sección cerrada para su rol', () => {
    const cerradas: [RegExp, readonly RolAyuda[]][] = [
      [/^\/portal\/mensajes/, PERMISOS.mensajes],
      [/^\/portal\/documentos/, PERMISOS.documentos],
    ]
    for (const rol of ROLES_PORTAL) {
      for (const r of recorridosPara(RECORRIDOS_PORTAL, contextoPortal(locals(rol)))) {
        for (const p of r.pasos) for (const [ruta, roles] of cerradas) if (ruta.test(p.pagina)) expect(roles, r.id).toContain(rol)
      }
    }
  })

  it('la tabla de permisos dice lo mismo que los endpoints', () => {
    const roles = (f: string) => [...leer(f).matchAll(/requireRole\(context, \[([^\]]+)\]/g)].map((m) => m[1].replace(/['\s]/g, '').split(','))
    const api = 'src/pages/api/portal'
    const casos: [string, readonly string[]][] = [
      [`${api}/facturas/[id]/pagar.ts`, PERMISOS.pagar],
      [`${api}/mensajes/index.ts`, PERMISOS.mensajes],
      [`${api}/mensajes/[id].ts`, PERMISOS.mensajes],
      [`${api}/documentos/index.ts`, PERMISOS.documentos],
      [`${api}/cuenta/equipo.ts`, PERMISOS.equipo],
    ]
    for (const [f, esperado] of casos) {
      expect(roles(f).length, f).toBeGreaterThan(0)
      for (const r of roles(f)) expect(r, f).toEqual([...esperado])
    }
  })

  it('en la demo y al mirar como cliente no se guarda nada a nombre de nadie', () => {
    expect(contextoPortal(locals('owner'))).toMatchObject({ usuario: '7', soloLectura: false, efimero: false })
    expect(contextoPortal(locals('owner', { portalDemo: true }))).toMatchObject({ usuario: 'demo', soloLectura: true, efimero: true })
    const l = locals('owner')
    l.portal!.impersonatedBy = 'mike'
    expect(contextoPortal(l)).toMatchObject({ usuario: 'vista', soloLectura: true, efimero: true })
  })

  it('primeros pasos: cada uno enseña un recorrido que ese rol tiene', () => {
    for (const rol of ROLES_PORTAL) {
      const suyos = PRIMEROS_PASOS.filter((p) => p.roles.includes(rol))
      expect(suyos.length).toBeGreaterThan(2)
      for (const p of suyos) expect(ids(rol), `${rol}: ${p.texto}`).toContain(p.recorrido)
    }
  })
})

describe('textos', () => {
  const textos = [
    ...RECORRIDOS_PORTAL.flatMap((r) => [r.titulo, r.resumen, ...r.pasos.flatMap((p) => [p.titulo, p.texto, p.enLectura, p.siNoHay, p.comoLlegar])]),
    ...Object.values(PISTAS_PORTAL).flatMap((p) => [p.titulo, p.que, p.hacer]),
    ...ZONAS_PORTAL.flatMap((z) => [z.titulo, z.texto]),
    ...PRIMEROS_PASOS.map((p) => p.texto),
  ].filter((t): t is string => !!t)

  it('caben en el globo y están en tuteo, sin rayas', () => {
    for (const t of textos) {
      expect(t.length, t).toBeLessThanOrEqual(165)
      expect(t, t).not.toMatch(/[\u2013\u2014]/)
      expect(t, t).not.toMatch(/\b(vos|podés|tenés|querés|tocá|escribí|elegí|mirá|usted|ustedes)\b/i)
    }
  })

  it('ids únicos', () => {
    const ids = RECORRIDOS_PORTAL.map((r) => r.id)
    expect(new Set(ids).size).toBe(ids.length)
  })
})

describe('escenas', () => {
  const ESCENAS: Escena[] = ['panorama', 'tocar', 'escribir', 'elegir', 'subir', 'leer', 'avanzar', 'correo', 'avisos', 'descargar', 'acceso', 'clave']

  it('todas dibujan algo, ocultas al lector de pantalla y con el texto escapado', () => {
    for (const e of ESCENAS) {
      const svg = dibujar(e, { etiqueta: '<img src=x>', ejemplo: '"><script>' })
      expect(svg, e).toContain('aria-hidden="true"')
      expect(svg, e).not.toMatch(/undefined|NaN|<img|<script/)
    }
  })

  it('el botón más largo de la escena «tocar» no llega a la hoja', () => {
    const w = Number(dibujar('tocar', { etiqueta: 'W'.repeat(60) }).match(/x="18" y="50" width="(\d+)"/)![1])
    expect(18 + w).toBeLessThan(204)
  })

  it('las puertas del dibujo de roles son las de la tabla de permisos', () => {
    for (const rol of ROLES_PORTAL) {
      const abiertas = [...dibujarRoles(rol).matchAll(/data-area="(\w+)"[^>]*data-abierta/g)].map((m) => m[1])
      expect(abiertas).toEqual(Object.entries(PERMISOS).filter(([, r]) => r.includes(rol)).map(([a]) => a))
    }
  })
})
