import { describe, expect, it } from 'vitest'
import type { ContextoAyuda, Paso, Recorrido } from '../src/data/ayuda/tipos'
import { empezar, irAPaso, leerEstado, pausar, terminar, VACIO, VIGENCIA_MS } from '../src/lib/ayuda/estado'
import { conector, enPaso, etiquetasMapa, ubicarFicha, ubicarGlobo, type Caja } from '../src/lib/ayuda/geometria'
import { casaRuta, coincide, etiquetaBoton, pasoInicial, queFalta, recorridosPara, resolverPaso, sugerido } from '../src/lib/ayuda/logica'

const paso = (p: Partial<Paso>): Paso => ({ pagina: '/a', titulo: 't', texto: 'x', escena: 'tocar', ...p })
const recorrido = (pasos: Partial<Paso>[]): Recorrido => ({ id: 'r', titulo: 'r', resumen: '', roles: ['owner'], pasos: pasos.map(paso) })
const en = (pagina: string, panel: string | null = null) => ({ pagina, panel })

describe('rutas con id', () => {
  it('casa cualquier segmento, no más ni menos', () => {
    expect(casaRuta('/f/[id]', '/f/2')).toBe(true)
    expect(casaRuta('/f/[id]', '/f')).toBe(false)
    expect(casaRuta('/f/[id]', '/f/')).toBe(false)
    expect(casaRuta('/f/[id]', '/f/2/simular')).toBe(false)
    expect(casaRuta('/f', '/f/2')).toBe(false)
  })
})

describe('qué paso toca', () => {
  const r = recorrido([{ objetivo: '#1' }, { panel: 'dlg' }, { panel: 'dlg' }, { pagina: '/b' }])

  it('empieza donde la persona ya está', () => {
    expect(pasoInicial(r, en('/a'))).toBe(0)
    expect(pasoInicial(r, en('/a', 'dlg'))).toBe(1)
    expect(pasoInicial(r, en('/otra'))).toBe(0)
  })

  it('avanza solo cuando la persona abre el panel', () => {
    expect(resolverPaso(r, 0, en('/a', 'dlg'))).toBe(1)
  })

  it('«Siguiente» sin haber abierto el panel espera ahí, no se salta el paso', () => {
    expect(resolverPaso(r, 1, en('/a'))).toBe(1)
  })

  it('no salta un lugar intermedio', () => {
    expect(resolverPaso(r, 0, en('/b'))).toBe(0)
    // Desde el panel sí: es el lugar que sigue, aunque quede un paso del panel.
    expect(resolverPaso(r, 1, en('/b'))).toBe(3)
  })
})

describe('pestañas y formularios en la misma página', () => {
  const p = paso({ panel: 'form-new' })
  const con = (panel: string | null, ...sueltos: string[]) => ({ pagina: '/a', panel, sueltos })

  it('cuentan como abiertos si están a la vista', () => {
    expect(queFalta(p, con(null))).toEqual({ que: 'abrir' })
    expect(queFalta(p, con(null, 'form-new'))).toBeNull()
  })

  it('una ventana encima los tapa', () => {
    expect(queFalta(p, con('dlg', 'form-new'))).toEqual({ que: 'cerrar' })
  })

  it('un paso sin panel sirve aunque haya un formulario abierto', () => {
    expect(queFalta(paso({}), con(null, 'form-new'))).toBeNull()
  })

  it('abrirlo hace avanzar el recorrido', () => {
    const r = recorrido([{ objetivo: '#btn' }, { panel: 'form-new' }])
    expect(resolverPaso(r, 0, con(null))).toBe(0)
    expect(pasoInicial(r, con(null))).toBe(0)
  })
})

describe('qué falta para llegar', () => {
  it('va en orden: página, cerrar lo que estorba, abrir', () => {
    const p = paso({ panel: 'dlg' })
    expect(queFalta(p, en('/b'))).toEqual({ que: 'pagina', href: '/a' })
    expect(queFalta(p, en('/a', 'otro'))).toEqual({ que: 'cerrar' })
    expect(queFalta(p, en('/a'))).toEqual({ que: 'abrir' })
    expect(queFalta(p, en('/a', 'dlg'))).toBeNull()
  })

  it('a un detalle se entra desde su lista', () => {
    const p = paso({ pagina: '/f/[id]', desde: '/f' })
    expect(queFalta(p, en('/a'))).toEqual({ que: 'pagina', href: '/f' })
    expect(queFalta(p, en('/f'))).toEqual({ que: 'entrar' })
    expect(queFalta(p, en('/f/9'))).toBeNull()
  })
})

describe('lo que se ofrece según quién mira', () => {
  const c: ContextoAyuda = { superficie: 'portal', idioma: 'es', usuario: '1', rol: 'owner', soloLectura: false, efimero: false }
  const rs: Recorrido[] = [
    { ...recorrido([{}, { roles: ['billing'] }]), id: 'uno' },
    { ...recorrido([{ escribe: true, enLectura: 'mirar', avanza: { tipo: 'envio', selector: '#f' } }]), id: 'dos', roles: ['owner', 'billing'] },
  ]

  it('filtra recorridos y pasos por rol', () => {
    expect(recorridosPara(rs, c).map((r) => [r.id, r.pasos.length])).toEqual([['uno', 1], ['dos', 1]])
    expect(recorridosPara(rs, { ...c, rol: 'billing' }).map((r) => r.id)).toEqual(['dos'])
  })

  it('en solo lectura cambia el texto y no espera un envío que no va a ocurrir', () => {
    const [, dos] = recorridosPara(rs, { ...c, soloLectura: true })
    expect(dos.pasos[0].texto).toBe('mirar')
    expect(dos.pasos[0].avanza).toBeUndefined()
    expect(rs[1].pasos[0].texto).toBe('x')
  })

  it('sugiere el primero sin hacer', () => {
    expect(sugerido(rs, ['uno'])?.id).toBe('dos')
    expect(sugerido(rs, ['uno', 'dos'])).toBeNull()
  })
})

describe('textos', () => {
  it('saca el botón de entre comillas y busca sin tildes', () => {
    expect(etiquetaBoton('Toca «Nueva consulta». Luego «Otra».')).toBe('Nueva consulta')
    expect(etiquetaBoton('«Desactivar» le cierra la sesión.')).toBe('Desactivar')
    expect(etiquetaBoton('Nada que tocar')).toBeUndefined()
    // Un estado o un ejemplo entre comillas no es un botón.
    expect(etiquetaBoton('Si dice «Al día», no debes nada.')).toBeUndefined()
    expect(coincide('contrasena cambiar', 'Cambia tu contraseña', 'cambiar')).toBe(true)
    expect(coincide('factura', 'Mensajes')).toBe(false)
  })
})

describe('avance guardado', () => {
  const t = 1_800_000_000_000

  it('cualquier basura guardada se descarta sin lanzar', () => {
    for (const malo of [null, '', '{', '[]', '7', 'null', '{"activa":3,"hechas":"x","pausada":[]}', '{"activa":{"id":"a","paso":-1}}']) {
      expect(leerEstado(malo, t)).toEqual(VACIO)
    }
    expect(leerEstado(JSON.stringify({ hechas: ['a', 'a', 4, ''] }), t).hechas).toEqual(['a'])
  })

  it('ida y vuelta completa', () => {
    const e = irAPaso(empezar(VACIO, 'a', 0, t), 2, 1, t)
    expect(leerEstado(JSON.stringify(e), t + 1000)).toEqual(e)
  })

  it('un recorrido viejo no se reabre solo: queda para seguirlo', () => {
    const e = JSON.stringify(irAPaso(empezar(VACIO, 'a', 0, t), 2, 1, t))
    const viejo = leerEstado(e, t + VIGENCIA_MS + 1)
    expect(viejo.activa).toBeNull()
    expect(viejo.pausada).toEqual({ id: 'a', paso: 2 })
    // Y con el reloj adelantado al guardarlo, tampoco.
    expect(leerEstado(e, t - VIGENCIA_MS - 1).activa).toBeNull()
  })

  it('salir guarda el punto; terminar lo cuenta una sola vez', () => {
    const a = irAPaso(empezar(VACIO, 'a', 0, t), 1, 1, t)
    expect(pausar(a)).toMatchObject({ activa: null, pausada: { id: 'a', paso: 1 } })
    const una = terminar(a)
    expect(una).toMatchObject({ activa: null, hechas: ['a'], reciente: null })
    expect(terminar(empezar(una, 'a', 0, t), true)).toMatchObject({ hechas: ['a'], reciente: 'a' })
  })
})

const dentro = (c: Caja, vw: number, vh: number) => c.left >= 0 && c.top >= 0 && c.left + c.width <= vw && c.top + c.height <= vh
const tapa = (a: Caja, b: Caja) => a.left < b.left + b.width && b.left < a.left + a.width && a.top < b.top + b.height && b.top < a.top + a.height

describe('dónde va cada cosa', () => {
  const ALTO = 380

  it('el globo nunca se sale ni tapa lo que señala', () => {
    for (const [vw, vh] of [[1440, 900], [1024, 768], [768, 1024]]) {
      for (let x = 0; x < vw - 90; x += 90) {
        for (let y = 0; y < vh - 40; y += 60) {
          const objetivo = { left: x, top: y, width: 90, height: 34 }
          const g = ubicarGlobo(objetivo, ALTO, vw, vh)
          expect(dentro(g, vw, vh), `${vw}x${vh} en ${x},${y}`).toBe(true)
          if (g.lado !== 'suelto') expect(tapa(g, objetivo), `${vw}x${vh} en ${x},${y}`).toBe(false)
        }
      }
    }
  })

  it('dentro de una ventana va a su lado y no tapa los demás campos', () => {
    const ventana = { left: 500, top: 200, width: 440, height: 420 }
    const g = ubicarGlobo({ left: 520, top: 260, width: 400, height: 40 }, ALTO, 1440, 900, 364, ventana)
    expect(g.lado).toBe('derecha')
    expect(tapa(g, ventana)).toBe(false)
    // Sin sitio a los lados vuelve a lo normal, sin salirse.
    const justo = ubicarGlobo({ left: 200, top: 260, width: 400, height: 40 }, ALTO, 800, 900, 364, { ...ventana, left: 180 })
    expect(justo.lado).toBe('abajo')
    expect(dentro(justo, 800, 900)).toBe(true)
  })

  it('en celular es una hoja en el borde contrario', () => {
    expect(ubicarGlobo({ left: 10, top: 80, width: 200, height: 40 }, 340, 390, 844)).toMatchObject({ modo: 'hoja', lado: 'abajo' })
    expect(ubicarGlobo({ left: 10, top: 700, width: 200, height: 40 }, 340, 390, 844)).toMatchObject({ modo: 'hoja', lado: 'arriba', top: 10 })
    // Más alta que la pantalla: se ve su comienzo, no su mitad.
    expect(ubicarGlobo({ left: 10, top: 17, width: 368, height: 821 }, 340, 390, 844)).toMatchObject({ lado: 'abajo' })
  })

  it('la ficha queda dentro de la pantalla aunque el término esté en una esquina', () => {
    for (const a of [{ left: 2, top: 4 }, { left: 1400, top: 4 }, { left: 1400, top: 870 }, { left: 2, top: 870 }]) {
      const s = ubicarFicha({ ...a, width: 30, height: 18 }, 180, 1440, 900)
      expect(dentro(s, 1440, 900)).toBe(true)
    }
  })

  it('el trazo une los dos bordes que se miran, o no existe', () => {
    const o = { left: 300, top: 100, width: 100, height: 40 }
    const t = conector(o, { left: 200, top: 200, width: 364, height: 300 })!
    expect(t.ay).toBe(200)
    expect(t.by).toBe(143)
    expect(conector(o, { left: 320, top: 110, width: 364, height: 300 })).toBeNull()
  })

  it('el camino del término a la ficha cuenta como estar en ella', () => {
    const ancla = { left: 100, top: 100, width: 40, height: 20 }
    const ficha = { left: 0, top: 140, width: 320, height: 150 }
    expect(enPaso({ x: 118, y: 130 }, ancla, ficha)).toBe(true)
    expect(enPaso({ x: 300, y: 124 }, ancla, ficha)).toBe(false)
    expect(enPaso({ x: 118, y: 60 }, ancla, ficha)).toBe(false)
  })

  it('los nombres del mapa no se tapan entre ellos', () => {
    const zonas = [0, 1, 2, 3].flatMap((f) => [0, 1, 2].map((c) => ({ left: 20 + c * 130, top: 40 + f * 60, width: 120, height: 50 })))
    const e = etiquetasMapa(zonas, zonas.map(() => 90), 420, 400).filter((x): x is Caja => !!x)
    expect(e.length).toBeGreaterThan(6)
    e.forEach((a, i) => {
      expect(dentro(a, 420, 400)).toBe(true)
      e.slice(i + 1).forEach((b) => expect(tapa(a, b)).toBe(false))
    })
  })
})
