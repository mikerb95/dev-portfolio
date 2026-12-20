import { describe, it, expect, vi, afterEach } from 'vitest'

vi.mock('../src/db', () => ({ db: {} }))

import { detectNewPatterns } from '../src/lib/security/anomaly'
import { lineaDeBloqueos } from '../src/lib/security/rollup'
import { cabecerasDeSondeo } from '../src/lib/monitors'

// Las alertas del micro-SIEM dicen si hubo bloqueo (RF-614): antes, "ruta
// sondeada N veces" se leía como un ataque que nadie frenó.

describe('alertas con estado de bloqueo', () => {
  it('una ruta nueva dice si sus orígenes quedaron bloqueados', () => {
    const [a] = detectNewPatterns([{ path: '/wp-json/x', count: 12 }], new Set(), 10, new Map([['/wp-json/x', { ips: 3, bloqueadas: 3 }]]))
    expect(a!.detail).toContain('sus 3 orígenes quedaron bloqueados')
    const [b] = detectNewPatterns([{ path: '/wp-json/x', count: 12 }], new Set(), 10, new Map([['/wp-json/x', { ips: 3, bloqueadas: 1 }]]))
    expect(b!.detail).toContain('1 de 3 orígenes bloqueados')
  })

  it('sin estado, el texto de siempre', () => {
    const [a] = detectNewPatterns([{ path: '/x', count: 12 }], new Set())
    expect(a!.detail).toBe("ruta nueva '/x' sondeada 12 veces (no vista antes)")
  })

  it('la línea resumen cuenta bloqueos por duración y señala lo que escapó', () => {
    expect(lineaDeBloqueos({ atacantes: 4, sinBloqueo: 0, nuevos24h: 3, nuevos7d: 1 })).toBe(
      'Bloqueos nuevos en la última hora: 4 IPs (3 por 24 h, 1 por 7 días). Las 4 IPs que atacaron en la hora quedaron bloqueadas.'
    )
    expect(lineaDeBloqueos({ atacantes: 2, sinBloqueo: 1, nuevos24h: 0, nuevos7d: 0 })).toContain('1 de 2 IPs que atacaron NO están bloqueadas')
  })
})

describe('monitor de uptime sobre mi propio sitio', () => {
  afterEach(() => vi.unstubAllEnvs())

  it('se identifica con CRON_SECRET solo ante codebymike.net', () => {
    vi.stubEnv('CRON_SECRET', 'secreto-de-prueba')
    expect(cabecerasDeSondeo('codebymike.net').Authorization).toBe('Bearer secreto-de-prueba')
    expect(cabecerasDeSondeo('www.codebymike.net').Authorization).toBe('Bearer secreto-de-prueba')
    expect(cabecerasDeSondeo('cliente.com').Authorization).toBeUndefined()
    expect(cabecerasDeSondeo('codebymike.net.evil.com').Authorization).toBeUndefined()
  })
})
