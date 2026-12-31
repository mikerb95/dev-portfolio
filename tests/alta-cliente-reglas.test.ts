import { describe, expect, it } from 'vitest'
import { REGLAS_DEFAULT } from '../src/data/plano'
import { clienteParecido, normalizarNombre, notaDeAlta, planDeAlta, slugLibre, slugProyecto, type PagoPedido, type PedidoAlta } from '../src/lib/alta-cliente-reglas'

const pedir = (p: Partial<PedidoAlta>) => planDeAlta({ moneda: 'COP', reglas: REGLAS_DEFAULT, ...p })
const plan = (p: Partial<PedidoAlta>) => {
  const r = pedir(p)
  if (!r.ok) throw new Error(r.error)
  return r.plan
}
const error = (p: Partial<PedidoAlta>) => {
  const r = pedir(p)
  return r.ok ? null : r.error
}
const montos = (p: Partial<PedidoAlta>) => plan(p).pagos.map((x) => x.monto)

describe('reparto de los pagos', () => {
  it('"mitad de anticipo" deja dos pagos iguales y crea el hito que hace falta', () => {
    const r = plan({ valorTotal: 3_000_000, pagos: [{ cuando: 'inicio', porcentaje: 50 }, { cuando: 'Publicación' }] })
    expect(r.pagos).toEqual([
      { concepto: 'Anticipo al firmar', monto: 1_500_000, pct: 50, vence: null, yaPagado: false },
      { concepto: 'Al cumplir: publicación', monto: 1_500_000, pct: 50, vence: null, yaPagado: false },
    ])
    expect(r.hitos).toEqual([{ titulo: 'Publicación', descripcion: null, fecha: null }])
    expect(r.deReglas).toBe(false)
  })

  it('la suma de los pagos es siempre el total exacto, aunque no sea redondo', () => {
    for (const total of [1_000_001, 2_345_678, 3_333_333, 9_999_999]) {
      for (const pagos of [
        [{ cuando: 'inicio', porcentaje: 33.33 }, { cuando: 'Diseño', porcentaje: 33.33 }, { cuando: 'Entrega', porcentaje: 33.33 }],
        [{ cuando: 'inicio', porcentaje: 40 }, { cuando: 'Entrega' }],
        [{ cuando: 'inicio' }, { cuando: 'Diseño' }, { cuando: 'Entrega' }],
        [{ cuando: 'inicio', valor: 500_000 }, { cuando: 'Entrega' }],
      ] as PagoPedido[][]) {
        expect(montos({ valorTotal: total, pagos }).reduce((a, b) => a + b, 0)).toBe(total)
      }
    }
  })

  it('valores en pesos: el que no trae nada es el resto, y sin total se suman', () => {
    expect(montos({ valorTotal: 3_000_000, pagos: [{ cuando: 'inicio', valor: 1_000_000 }, { cuando: 'Entrega' }] })).toEqual([1_000_000, 2_000_000])
    expect(plan({ pagos: [{ cuando: 'inicio', valor: 700_000 }, { cuando: 'Entrega', valor: 900_000 }] }).total).toBe(1_600_000)
  })

  it('dice qué parte del total es cada pago solo cuando da exacto', () => {
    const pcts = (valor: number) => plan({ valorTotal: 3_000_000, pagos: [{ cuando: 'inicio', valor }, { cuando: 'Entrega' }] }).pagos.map((p) => p.pct)
    expect(pcts(1_650_000)).toEqual([55, 45])
    expect(pcts(1_000_000)).toEqual([null, null])
  })

  it('lo que no cuadra vuelve como error para que el asistente pregunte, nunca se corrige solo', () => {
    expect(error({ valorTotal: 3_000_000, pagos: [{ cuando: 'inicio', porcentaje: 50 }, { cuando: 'Entrega', porcentaje: 40 }] })).toMatch(/suman 90 %/)
    expect(error({ valorTotal: 3_000_000, pagos: [{ cuando: 'inicio', valor: 1_000_000 }, { cuando: 'Entrega', valor: 1_000_000 }] })).toMatch(/2\.000\.000.*3\.000\.000/)
    expect(error({ valorTotal: 1_000_000, pagos: [{ cuando: 'inicio', valor: 1_000_000 }, { cuando: 'Entrega' }] })).toMatch(/cero/)
    expect(error({ pagos: [{ cuando: 'inicio', porcentaje: 50 }, { cuando: 'Entrega' }] })).toMatch(/valorTotal/)
    expect(error({ valorTotal: 3_000_000, pagos: [{ cuando: 'inicio', porcentaje: 50 }, { cuando: 'Diseño' }, { cuando: 'Entrega' }] })).toMatch(/Solo uno/)
    expect(error({ valorTotal: 3_000_000, pagos: [{ cuando: 'inicio', porcentaje: 50, valor: 2_000_000 }, { cuando: 'Entrega' }] })).toMatch(/no coinciden/)
  })

  it('acepta el valor y su porcentaje juntos si dicen lo mismo', () => {
    expect(montos({ valorTotal: 3_000_000, pagos: [{ cuando: 'inicio', porcentaje: 50, valor: 1_500_000 }, { cuando: 'Entrega', porcentaje: 50, valor: 1_500_000 }] })).toEqual([1_500_000, 1_500_000])
  })

  it('un solo pago al inicio se llama pago único', () => {
    expect(plan({ valorTotal: 800_000, pagos: [{ cuando: 'al firmar' }] }).pagos[0]).toMatchObject({ concepto: 'Pago único al firmar', monto: 800_000 })
  })

  it('sin valor ni pagos no hay cuentas, pero los hitos de Mike se conservan', () => {
    expect(plan({ hitos: [{ titulo: 'Diseño', fecha: '2027-01-15' }] })).toEqual({
      total: null,
      hitos: [{ titulo: 'Diseño', descripcion: null, fecha: '2027-01-15' }],
      pagos: [],
      deReglas: false,
    })
  })
})

describe('cuándo se paga', () => {
  it('el pago cae en el hito que nombró Mike, sin importar tildes ni mayúsculas', () => {
    const r = plan({ valorTotal: 2_000_000, hitos: [{ titulo: 'Diseño aprobado' }, { titulo: 'Entrega con Wompi' }], pagos: [{ cuando: 'diseno APROBADO' }, { cuando: 'entrega con wompi' }] })
    // Solo baja la primera letra: "Wompi" sigue siendo un nombre propio.
    expect(r.pagos.map((p) => p.concepto)).toEqual(['Al cumplir: diseño aprobado', 'Al cumplir: entrega con Wompi'])
    expect(r.hitos).toHaveLength(2)
  })

  it('un pago a un hito que no existe dice cuáles hay', () => {
    expect(error({ valorTotal: 2_000_000, hitos: [{ titulo: 'Diseño' }], pagos: [{ cuando: 'inicio' }, { cuando: 'Lanzamiento' }] })).toMatch(/"Lanzamiento".*Diseño/)
  })

  it('las cuotas por calendario no crean hitos que el cliente vería en su portal', () => {
    const r = plan({
      valorTotal: 3_000_000,
      pagos: ['2027-01-30', '2027-02-28', '2027-03-30'].map((vence) => ({ cuando: 'fecha', vence })),
    })
    expect(r.hitos).toEqual([])
    expect(r.pagos.map((p) => [p.concepto, p.monto, p.vence])).toEqual([
      ['Cuota 1 de 3', 1_000_000, '2027-01-30'],
      ['Cuota 2 de 3', 1_000_000, '2027-02-28'],
      ['Cuota 3 de 3', 1_000_000, '2027-03-30'],
    ])
    expect(error({ valorTotal: 3_000_000, pagos: [{ cuando: 'fecha' }] })).toMatch(/vence/)
  })

  it('rechaza fechas que no existen e hitos repetidos', () => {
    expect(error({ valorTotal: 1_000_000, pagos: [{ cuando: 'inicio', vence: '2027-02-30' }] })).toMatch(/2027-02-30/)
    expect(error({ hitos: [{ titulo: 'Diseño', fecha: '2027-13-01' }] })).toMatch(/fecha válida/)
    expect(error({ hitos: [{ titulo: 'Diseño' }, { titulo: 'diseño ' }] })).toMatch(/dos hitos/)
  })
})

describe('regla de Plano cuando Mike no dice cómo le pagan', () => {
  it('cambia según el monto y crea los hitos de esos pagos', () => {
    expect(plan({ valorTotal: 1_200_000 })).toMatchObject({ deReglas: true, hitos: [{ titulo: 'Publicación' }] })
    expect(montos({ valorTotal: 1_200_000 })).toEqual([600_000, 600_000])
    expect(montos({ valorTotal: 3_000_000 })).toEqual([1_200_000, 900_000, 900_000])
    const grande = plan({ valorTotal: 10_000_000 })
    expect(grande.pagos.map((p) => p.monto)).toEqual([3_000_000, 2_500_000, 2_500_000, 2_000_000])
    expect(grande.hitos.map((h) => h.titulo)).toEqual(['Primera entrega', 'Segunda entrega', 'Publicación'])
    // Lo que verá el cliente no trae promesas que nadie hizo ("equipo capacitado").
    expect(grande.hitos.every((h) => h.descripcion === null)).toBe(true)
  })

  it('usa los hitos que nombró Mike y junta los pagos que caen en el mismo', () => {
    const dos = plan({ valorTotal: 10_000_000, hitos: [{ titulo: 'Diseño' }, { titulo: 'Entrega' }] })
    expect(dos.pagos.map((p) => [p.concepto, p.monto, p.pct])).toEqual([
      ['Anticipo al firmar', 3_000_000, 30],
      ['Al cumplir: diseño', 2_500_000, 25],
      ['Al cumplir: entrega', 4_500_000, 45],
    ])
    const tres = plan({ valorTotal: 10_000_000, hitos: [{ titulo: 'A' }, { titulo: 'B' }, { titulo: 'C' }] })
    expect(tres.pagos.map((p) => p.concepto)).toEqual(['Anticipo al firmar', 'Al cumplir: a', 'Al cumplir: b', 'Al cumplir: c'])
    // El último pago siempre va en el último hito, aunque haya más hitos que pagos.
    const cinco = plan({ valorTotal: 1_200_000, hitos: ['A', 'B', 'C', 'D', 'E'].map((titulo) => ({ titulo })) })
    expect(cinco.pagos.map((p) => p.concepto)).toEqual(['Anticipo al firmar', 'Al cumplir: e'])
  })

  it('en dólares usa los topes en dólares', () => {
    expect(plan({ moneda: 'USD', valorTotal: 400 }).pagos.map((p) => p.monto)).toEqual([200, 200])
    expect(plan({ moneda: 'USD', valorTotal: 1_000 }).pagos.map((p) => p.pct)).toEqual([40, 30, 30])
  })
})

describe('nota interna', () => {
  it('guarda el valor y cada pago con lo que pasó con su cuenta', () => {
    const r = plan({ valorTotal: 3_000_000, pagos: [{ cuando: 'inicio', porcentaje: 50, yaPagado: true }, { cuando: 'Publicación', vence: '2027-02-28' }] })
    const nota = notaDeAlta(r, 'COP', '2026-12-28')
    expect(nota).toContain('el 2026-12-28')
    expect(nota).toContain('3.000.000 COP')
    expect(nota).toMatch(/Anticipo al firmar, .*1\.500\.000 COP \(50 %\), ya pagado/)
    expect(nota).toMatch(/publicación, .*vence el 2027-02-28, cuenta de cobro en borrador/)
    expect(notaDeAlta(plan({ moneda: 'USD', valorTotal: 400 }), 'USD', '2026-12-28')).toMatch(/sin cuenta de cobro \(es en dólares\)/)
  })
})

describe('nombres parecidos', () => {
  const ficha = (nombre: string, empresa: string | null = null) => ({ nombre, empresa })

  it('no distingue tildes, mayúsculas ni el tipo de sociedad', () => {
    expect(normalizarNombre('Panadería Sur S.A.S.')).toBe('panaderia sur')
    expect(normalizarNombre('NORTE  S A S')).toBe('norte')
    expect(normalizarNombre('SAS')).toBe('sas')
    expect(clienteParecido({ empresa: 'Norte SAS' }, ficha('Laura', 'NORTE S.A.S'))).toBe(true)
    // En las fichas viejas la empresa está escrita en el nombre.
    expect(clienteParecido({ empresa: 'Norte SAS' }, ficha('Norte'))).toBe(true)
  })

  it('reconoce un nombre dentro de otro y una letra cambiada', () => {
    expect(clienteParecido({ empresa: 'Gorillaz' }, ficha('Gorillaz Barber'))).toBe(true)
    expect(clienteParecido({ empresa: 'Ekosolv' }, ficha('Laura', 'Eko Solv SAS'))).toBe(true)
    expect(clienteParecido({ empresa: 'Ekosolf' }, ficha('Laura', 'Ekosolv'))).toBe(true)
    expect(clienteParecido({ contacto: 'Laura Gómez' }, ficha('Laura Gomez Ruiz'))).toBe(true)
  })

  it('no confunde negocios que solo comparten el tipo, ni personas que comparten el nombre de pila', () => {
    expect(clienteParecido({ empresa: 'Restaurante' }, ficha('Restaurante El Sol'))).toBe(false)
    expect(clienteParecido({ empresa: 'Panadería Norte' }, ficha('Panadería Sur'))).toBe(false)
    expect(clienteParecido({ contacto: 'Laura' }, ficha('Laura Gómez'))).toBe(false)
    expect(clienteParecido({ contacto: 'Laura Pérez' }, ficha('Laura Gómez'))).toBe(false)
    expect(clienteParecido({ empresa: 'Norte SAS', contacto: 'Laura' }, ficha('Laura', 'Sur SAS'))).toBe(true) // mismo contacto escrito igual
    expect(clienteParecido({ empresa: 'Norte SAS' }, ficha('Pedro', 'Sur SAS'))).toBe(false)
  })
})

describe('slug del proyecto', () => {
  it('lleva el cliente para que no todos sean "pagina-web", sin repetirlo', () => {
    expect(slugProyecto('Página web', 'Norte S.A.S.')).toBe('pagina-web-norte')
    expect(slugProyecto('Página web de Norte SAS', 'Norte SAS')).toBe('pagina-web-de-norte-sas')
    expect(slugProyecto('¡¡!!', '¿?')).toBe('proyecto')
    expect(slugProyecto('x'.repeat(120), 'Norte').length).toBeLessThanOrEqual(72)
  })

  it('toma el primero libre', () => {
    expect(slugLibre('web', new Set())).toBe('web')
    expect(slugLibre('web', new Set(['web', 'web-2', 'web-norte']))).toBe('web-3')
  })
})
