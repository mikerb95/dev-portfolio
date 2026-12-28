import { describe, it, expect, beforeEach, vi } from 'vitest'

// El módulo importa ../src/db (crea cliente Turso al cargar). Solo ejercemos la
// lógica pura y la capa en memoria, así que el stub inerte basta.
vi.mock('../src/db', () => ({ db: {} }))

import { claveDeLimite, enforceLimit, planDurableConsult, memHit, _resetMem } from '../src/lib/security/ratelimit-durable'

beforeEach(() => _resetMem())

describe('planDurableConsult', () => {
  it('bloquea sin DB cuando el contador local ya supera el límite', () => {
    expect(planDurableConsult(11, 10, 0.8)).toBe('block')
  })
  it('permite barato mientras no se alcanza la compuerta', () => {
    // gate = floor(10 * 0.8) = 8 → count<=8 permite sin DB
    expect(planDurableConsult(1, 10, 0.8)).toBe('allow')
    expect(planDurableConsult(8, 10, 0.8)).toBe('allow')
  })
  it('consulta la capa durable en la zona de peligro', () => {
    expect(planDurableConsult(9, 10, 0.8)).toBe('consult')
    expect(planDurableConsult(10, 10, 0.8)).toBe('consult')
  })
  it('deferUntil=0 consulta siempre desde el primer hit', () => {
    expect(planDurableConsult(1, 5, 0)).toBe('consult')
  })
  it('deferUntil fuera de rango se acota (no NaN, no ≥1)', () => {
    expect(planDurableConsult(1, 10, Number.NaN)).toBe('consult') // NaN→0
    expect(planDurableConsult(10, 10, 5)).toBe('consult') // 5→0.99, gate=9
  })
})

describe('memHit · ventana fija', () => {
  it('incrementa dentro de la ventana', () => {
    const t = 1_000_000
    expect(memHit('k', 60_000, t).count).toBe(1)
    expect(memHit('k', 60_000, t + 100).count).toBe(2)
    expect(memHit('k', 60_000, t + 200).count).toBe(3)
  })
  it('reinicia al expirar la ventana', () => {
    const t = 1_000_000
    memHit('k', 1_000, t)
    memHit('k', 1_000, t + 500)
    expect(memHit('k', 1_000, t + 1_001).count).toBe(1)
  })
  it('claves distintas no interfieren', () => {
    const t = 2_000_000
    memHit('a', 60_000, t)
    expect(memHit('b', 60_000, t).count).toBe(1)
  })
})

describe('claveDeLimite · IPv6 se cuenta por red', () => {
  it('cambia la IPv6 del final por su /64 y deja lo demás intacto', () => {
    expect(claveDeLimite('contact:2800:e2:1a80:1234:aaaa:bbbb:cccc:dddd')).toBe('contact:2800:e2:1a80:1234::/64')
    expect(claveDeLimite('fp:join:2800:e2:1a80:1234::1')).toBe('fp:join:2800:e2:1a80:1234::/64')
    for (const k of ['contact:190.1.2.3', 'ip:unknown', 'portal-live:abc123', 'fp:beat:sala:9f8e7d', 'sin-separador']) {
      expect(claveDeLimite(k)).toBe(k)
    }
  })
  it('rotar de dirección dentro del /64 ya no esquiva el límite', async () => {
    const intento = (n: number) => enforceLimit(`x:2800:e2:1a80:1234::${n.toString(16)}`, { limit: 3, windowMs: 60_000, deferUntil: 0.99 })
    const r = []
    for (let i = 1; i <= 5; i++) r.push((await intento(i)).allowed)
    expect(r).toEqual([true, true, true, false, false])
  })
})
