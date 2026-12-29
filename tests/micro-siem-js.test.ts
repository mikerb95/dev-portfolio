import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { generarMicroSiemJs } from '../scripts/build-micro-siem.mjs'
import { claveDeRed } from '../src/lib/security/red'
import type * as Motor from '../src/lib/security/classify'

// El motor que se copia a otros proyectos se genera desde este. Si alguien
// cambia una regla y olvida regenerar, los demás se quedarían con la vieja.

type Caso = { metodo?: string; ruta: string; consulta?: string; ua?: string; cabeceras?: string[]; regla: string | null; bloquea?: boolean }
const leer = (ruta: string) => readFileSync(join(process.cwd(), ruta), 'utf8')

describe('motor portable del micro-SIEM', () => {
  it('coincide con lo que generan las reglas actuales (si falla: npm run micro-siem:build)', () => {
    expect(leer('instrumentacion/micro-siem.mjs')).toBe(generarMicroSiemJs())
  })

  it('pasa los mismos casos que el original', async () => {
    // Por variable: el .mjs no trae tipos y TypeScript no tiene por qué leerlo.
    const ruta = join(process.cwd(), 'instrumentacion/micro-siem.mjs')
    const motor = (await import(/* @vite-ignore */ ruta)) as typeof Motor & { claveDeRed: typeof claveDeRed }
    const { casos } = JSON.parse(leer('tests/fixtures/micro-siem-casos.json')) as { casos: Caso[] }
    const mal = casos.filter((c) => {
      const r = motor.classify({ method: c.metodo ?? 'GET', path: c.ruta, query: c.consulta ?? '', userAgent: c.ua ?? 'Mozilla/5.0', cabeceras: c.cabeceras })
      return (r?.ruleId ?? null) !== c.regla || (r && r.bloquea !== c.bloquea)
    })
    expect(mal).toEqual([])
    expect(motor.claveDeRed('2800:e2:0:1234::1')).toBe(claveDeRed('2800:e2:0:1234::1'))
  })
})
