import { describe, expect, it } from 'vitest'
import { AREAS, PROGRAMA, SALA } from '../src/data/propuesta-capacitacion'
import { conteos } from '../src/lib/motion/propuesta-guion'

describe('conteos de la votación', () => {
  it('arranca en cero y cuenta un voto por paso', () => {
    const c = conteos(['reviso', 'uso', 'reviso'])
    expect(c[0]).toEqual({ respondieron: 0, uso: 0, reviso: 0 })
    expect(c.map((e) => e.respondieron)).toEqual([0, 1, 2, 3])
  })
  it('las dos barras siempre suman 100', () => {
    for (const e of conteos(['reviso', 'reviso', 'uso', 'reviso', 'uso', 'uso']).slice(1)) expect(e.uso + e.reviso).toBe(100)
  })
  it('la sala de la portada termina en 75 y 25, lo mismo que dice el paso 3', () => {
    expect(conteos(SALA.map((s) => s.voto)).at(-1)).toEqual({ respondieron: 4, uso: 25, reviso: 75 })
  })
})

describe('sala de la portada', () => {
  it('cada persona es de un área que la propuesta presenta, con su mismo color', () => {
    for (const { persona } of SALA) expect(AREAS.find((a) => a.nombre === persona.area)?.color).toBe(persona.color)
  })
  it('no repite áreas', () => {
    expect(new Set(SALA.map((s) => s.persona.area)).size).toBe(SALA.length)
  })
  it('cada sesión y cada área tienen su dibujo', () => {
    const dibujos = [...PROGRAMA, ...AREAS].map((x) => x.dibujo)
    expect(new Set(dibujos).size).toBe(dibujos.length)
  })
})
