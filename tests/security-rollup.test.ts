import { describe, it, expect, vi } from 'vitest'

vi.mock('../src/db', () => ({ db: {} }))

import {
  aggregateByCategory,
  baselineDe,
  cruzarBloqueos,
  floorHour,
  floorDay,
  paisesConocidos,
  paisesDeVentana,
  rutasConocidas,
  rutasDeVentana,
  seriesPorHora,
  type FilaHistorial,
  type RawEvent,
} from '../src/lib/security/rollup'

const ev = (over: Partial<RawEvent> = {}): RawEvent => ({
  ip: '1.1.1.1',
  path: '/',
  category: 'recon_cms',
  country: 'US',
  hits: 1,
  ...over,
})

describe('aggregateByCategory', () => {
  it('suma hits por categoría y cuenta IPs únicas', () => {
    const out = aggregateByCategory([
      ev({ category: 'injection', ip: 'a', hits: 3 }),
      ev({ category: 'injection', ip: 'b', hits: 2 }),
      ev({ category: 'injection', ip: 'a', hits: 1 }),
    ])
    expect(out).toHaveLength(1)
    expect(out[0]!.count).toBe(6)
    expect(out[0]!.uniqueIps).toBe(2)
  })

  it('elige topPath y topCountry por hits ponderados', () => {
    const [agg] = aggregateByCategory([
      ev({ path: '/a', country: 'CO', hits: 1 }),
      ev({ path: '/b', country: 'RU', hits: 5 }),
      ev({ path: '/a', country: 'CO', hits: 1 }),
    ])
    expect(agg!.topPath).toBe('/b')
    expect(agg!.topCountry).toBe('RU')
  })

  it('separa categorías distintas', () => {
    const out = aggregateByCategory([ev({ category: 'a' }), ev({ category: 'b' })])
    expect(out.map((o) => o.category).sort()).toEqual(['a', 'b'])
  })

  it('trata hits<=0 como 1 (defensa)', () => {
    const [agg] = aggregateByCategory([ev({ hits: 0 }), ev({ hits: -5 })])
    expect(agg!.count).toBe(2)
  })

  it('ignora country nulo para topCountry', () => {
    const [agg] = aggregateByCategory([ev({ country: null }), ev({ country: null })])
    expect(agg!.topCountry).toBeNull()
  })

  it('deja fuera el rastro de auditoría: no es tráfico hostil', () => {
    // Sin esto, un día de mucho trabajo en el panel saldría como anomalía.
    const out = aggregateByCategory([
      ev({ category: 'injection' }),
      ev({ category: 'admin_action', path: '/admin#@mikerb95' }),
      ev({ category: 'cobro', path: '/api/mis-pagos/lookup' }),
    ])
    expect(out.map((o) => o.category)).toEqual(['injection'])
  })
})

describe('floorHour / floorDay', () => {
  it('trunca a la hora y al día UTC', () => {
    const t = Date.UTC(2026, 6, 9, 14, 37, 12)
    expect(new Date(floorHour(t)).toISOString()).toBe('2026-07-09T14:00:00.000Z')
    expect(new Date(floorDay(t)).toISOString()).toBe('2026-07-09T00:00:00.000Z')
  })
})

describe('seriesPorHora · la baseline', () => {
  const NOW = Date.UTC(2026, 11, 28, 14, 20)
  const hora = (dias: number, h: number, category: string, count: number, extra: Partial<FilaHistorial> = {}): FilaHistorial => ({
    at: Date.UTC(2026, 11, 28 - dias, h),
    category,
    count,
    topPath: null,
    topCountry: null,
    ...extra,
  })

  it('compara con la misma hora de cada día y pone cero donde no hubo nada', () => {
    // A las 14:20 la ventana es 13:20-14:20: su centro cae en la hora 13.
    const h = seriesPorHora([hora(10, 13, 'injection', 1), hora(3, 13, 'injection', 7), hora(3, 14, 'injection', 99)], NOW)
    expect(h.dias).toBe(10)
    expect(baselineDe(h, 'injection')).toEqual([0, 0, 7, 0, 0, 0, 0, 0, 0, 1])
  })
  it('una categoría que nunca se vio tiene una historia de ceros, no una vacía', () => {
    expect(baselineDe(seriesPorHora([hora(6, 13, 'recon_cms', 2)], NOW), 'injection')).toEqual([0, 0, 0, 0, 0, 0])
  })
  it('recién instalado no inventa un mes de ceros', () => {
    expect(seriesPorHora([], NOW).dias).toBe(0)
    expect(baselineDe(seriesPorHora([hora(0, 9, 'recon_cms', 2)], NOW), 'recon_cms')).toEqual([])
  })
  it('recuerda rutas y países ya vistos', () => {
    const h = [hora(2, 5, 'recon_cms', 3, { topPath: '/wp-admin', topCountry: 'NL' }), hora(1, 8, 'injection', 1)]
    expect([...rutasConocidas(h)]).toEqual(['/wp-admin'])
    expect([...paisesConocidos(h)]).toEqual(['NL'])
  })
})

describe('la ventana evaluada', () => {
  it('no cuenta lo ya bloqueado ni la auditoría como ruta sondeada', () => {
    const r = rutasDeVentana([
      ev({ path: '/x', hits: 2 }),
      ev({ path: '/y', hits: 5 }),
      ev({ path: '/x', hits: 4 }),
      ev({ path: '/z', category: 'blocklist', hits: 90 }),
      ev({ path: '/admin', category: 'admin_action', hits: 90 }),
    ])
    expect(r).toEqual([{ path: '/x', count: 6 }, { path: '/y', count: 5 }])
  })
  it('países: solo severidad alta o crítica', () => {
    const r = paisesDeVentana([ev({ severity: 'high', country: 'RU', hits: 3 }), ev({ severity: 'low', country: 'CO', hits: 50 }), ev({ severity: 'critical', country: null })])
    expect(r).toEqual([{ country: 'RU', count: 3 }])
  })
  it('cruza con los bloqueos por red, y lo que solo se observa no es un atacante suelto', () => {
    const r = cruzarBloqueos(
      [
        ev({ ip: '2800:e2:1:2::1', path: '/.env', severity: 'high' }),
        ev({ ip: '2800:e2:1:2::99', path: '/.env', severity: 'high' }),
        ev({ ip: '9.9.9.9', path: '/.env', severity: 'high' }),
        ev({ ip: '8.8.8.8', path: '/viejo.php', severity: 'low' }),
        ev({ ip: '7.7.7.7', path: '/wp-login.php', severity: 'medium', ruleId: 'honeypot.navegador' }),
      ],
      new Set(['2800:e2:1:2::/64']),
      ['recon_cms']
    )
    expect(r.porRuta.get('/.env')).toEqual({ ips: 2, bloqueadas: 1 })
    expect(r).toMatchObject({ atacantes: 2, sinBloqueo: 1 })
  })
})
