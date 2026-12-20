import { describe, it, expect, beforeEach } from 'vitest'
import { esHostDeBuscador, verificarBuscador, _resetBuscadores } from '../src/lib/security/buscadores'

// Un buscador verificado no se bloquea nunca (RF-614). La prueba es la del
// propio Google y Bing: DNS inverso a su dominio y directo de vuelta a la IP.

const resolver = (ptr: Record<string, string[] | Error>, a: Record<string, string[]>) => ({
  reverse: async (ip: string) => {
    const r = ptr[ip]
    if (r instanceof Error) throw r
    if (!r) throw Object.assign(new Error('ENOTFOUND'), { code: 'ENOTFOUND' })
    return r
  },
  lookup: async (host: string) => (a[host] ?? []).map((address) => ({ address })),
})

beforeEach(() => _resetBuscadores())

describe('esHostDeBuscador', () => {
  it('acepta Google y Bing, rechaza imitaciones', () => {
    expect(esHostDeBuscador('crawl-66-249-66-1.googlebot.com')).toBe(true)
    expect(esHostDeBuscador('rate-limited-proxy-66-249-90-77.google.com.')).toBe(true)
    expect(esHostDeBuscador('msnbot-157-55-39-1.search.msn.com')).toBe(true)
    expect(esHostDeBuscador('googlebot.com.evil.net')).toBe(false)
    expect(esHostDeBuscador('fakegooglebot.com')).toBe(false)
  })
})

describe('verificarBuscador', () => {
  it('PTR de Google que resuelve de vuelta a la IP: verificado', async () => {
    const r = resolver({ '66.249.66.1': ['crawl-66-249-66-1.googlebot.com'] }, { 'crawl-66-249-66-1.googlebot.com': ['66.249.66.1'] })
    expect(await verificarBuscador('66.249.66.1', 0, r)).toBe('verificado')
  })

  it('PTR de Google que resuelve a OTRA IP: falso', async () => {
    const r = resolver({ '6.6.6.6': ['crawl-1.googlebot.com'] }, { 'crawl-1.googlebot.com': ['66.249.66.1'] })
    expect(await verificarBuscador('6.6.6.6', 0, r)).toBe('falso')
  })

  it('sin PTR (lo normal en un escáner): falso', async () => {
    expect(await verificarBuscador('6.6.6.7', 0, resolver({}, {}))).toBe('falso')
  })

  it('DNS caído o lento: desconocido (no se bloquea) y no se cachea', async () => {
    const caido = resolver({ '66.249.66.2': Object.assign(new Error('x'), { code: 'ETIMEOUT' }) }, {})
    expect(await verificarBuscador('66.249.66.2', 0, caido)).toBe('desconocido')
    const bien = resolver({ '66.249.66.2': ['crawl.googlebot.com'] }, { 'crawl.googlebot.com': ['66.249.66.2'] })
    expect(await verificarBuscador('66.249.66.2', 0, bien)).toBe('verificado')
  })
})
