import { describe, it, expect, vi } from 'vitest'

vi.mock('../src/db', () => ({ db: {} }))

import { detectNewPatterns, detectSpikes, type Anomaly } from '../src/lib/security/anomaly'
import { anomaliasNuevas } from '../src/lib/security/anomaly-store'

// Qué se vuelve a avisar y qué no. Los dos errores posibles cuestan: repetir
// cansa hasta que nadie mira, y callar de más esconde un ataque detrás de otro.

const pico = (category: string, observed: number): Anomaly =>
  detectSpikes([{ category, observed, baseline: [0, 0, 0, 0, 0, 0] }])[0]!
const ruta = (path: string, count: number): Anomaly => detectNewPatterns([{ path, count }], new Set())[0]!

describe('anomaliasNuevas', () => {
  it('no repite el pico de la misma categoría mientras siga abierto', () => {
    expect(anomaliasNuevas([pico('bad_bot', 60)], [pico('bad_bot', 50)])).toEqual([])
  })
  it('un pico abierto de una categoría no calla el de otra', () => {
    expect(anomaliasNuevas([pico('injection', 40)], [pico('bad_bot', 50)])).toHaveLength(1)
  })
  it('también distingue los picos sin historia', () => {
    const sinHistoria = detectSpikes([{ category: 'injection', observed: 80, baseline: [] }])[0]!
    expect(anomaliasNuevas([pico('injection', 90)], [sinHistoria])).toEqual([])
    expect(anomaliasNuevas([pico('bad_bot', 90)], [sinHistoria])).toHaveLength(1)
  })
  it('si triplica lo ya avisado, vuelve a avisar', () => {
    expect(anomaliasNuevas([pico('injection', 149)], [pico('injection', 50)])).toEqual([])
    expect(anomaliasNuevas([pico('injection', 150)], [pico('injection', 50)])).toHaveLength(1)
  })
  it('un escáner que inventa rutas da un aviso, no uno por ruta', () => {
    expect(anomaliasNuevas([ruta('/b', 12)], [ruta('/a', 11)])).toEqual([])
  })
})
