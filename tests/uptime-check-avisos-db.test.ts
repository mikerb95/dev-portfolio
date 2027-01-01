import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

// BD libsql en archivo temporal con el schema real (todas las migraciones).
vi.mock('../src/db', async () => {
  const { createClient } = await import('@libsql/client')
  const { drizzle } = await import('drizzle-orm/libsql')
  const { tmpdir } = await import('node:os')
  const { join } = await import('node:path')
  const schema = await import('../src/db/schema')
  const client = createClient({ url: `file:${join(tmpdir(), `uptime-avisos-${process.pid}-${Date.now()}.db`)}` })
  return { db: drizzle(client, { schema }), __client: client }
})
const red = vi.hoisted(() => ({ arriba: true, certificado: null as Date | null }))
vi.mock('../src/lib/monitors', () => ({
  probe: async () => ({ ok: red.arriba, state: red.arriba ? 'up' : 'down', statusCode: red.arriba ? 200 : null, responseMs: 90, error: red.arriba ? null : 'sin respuesta' }),
  fetchSslExpiry: async () => red.certificado,
}))
// Lo que viaja en el mismo cron y no tiene que ver con los avisos de sitios.
vi.mock('auth-astro/server', () => ({ getSession: async () => null }))
vi.mock('../src/lib/device-sessions', () => ({ sweepSessions: async () => {} }))
vi.mock('../src/lib/fingerprint', () => ({ sweepFpRooms: async () => {} }))
vi.mock('../src/lib/racha-aviso', () => ({ avisarRachaSiToca: async () => {} }))
vi.mock('../src/lib/cron-runs', () => ({ conRegistro: (_: string, fn: unknown) => fn, silenciosPorAvisar: async () => [] }))

import { readdirSync, readFileSync } from 'node:fs'
import { sql } from 'drizzle-orm'
import { db } from '../src/db'
import { appSettings, monitorChecks, monitorIncidents, monitors } from '../src/db/schema'
import { GET } from '../src/pages/api/cron/uptime-check'

// Cinco minutos después de medianoche en Bogotá: el primer sondeo que ve el
// certificado con un día menos.
const MEDIANOCHE = new Date('2027-03-10T05:05:00Z')
const LAS_OCHO = String(Date.parse('2027-03-10T13:00:00Z') / 1000)

let enviados: { cuerpo: string; h: Record<string, string> }[] = []
const sondear = async () => {
  const r = await GET({ request: new Request('https://sitio.prueba/api/cron/uptime-check', { headers: { authorization: 'Bearer secreto-de-prueba' } }) } as never)
  expect(r.status).toBe(200)
}

beforeAll(async () => {
  for (const f of readdirSync('drizzle').filter((x) => x.endsWith('.sql')).sort())
    for (const s of readFileSync(`drizzle/${f}`, 'utf8').split('--> statement-breakpoint')) if (s.trim()) await db.run(sql.raw(s))
}, 60_000)

beforeEach(async () => {
  for (const t of [monitorIncidents, monitorChecks, monitors, appSettings]) await db.delete(t)
  enviados = []
  red.arriba = true
  red.certificado = new Date('2027-03-23T12:00:00Z')
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(MEDIANOCHE)
  vi.stubEnv('CRON_SECRET', 'secreto-de-prueba')
  vi.stubEnv('NTFY_TOPIC', 'tema-de-prueba')
  vi.stubEnv('NTFY_SERVER', 'https://avisos.prueba')
  vi.stubEnv('RESEND_API_KEY', '')
  vi.stubGlobal('fetch', vi.fn(async (_url: string, init?: RequestInit) => {
    enviados.push({ cuerpo: String(init?.body), h: init?.headers as Record<string, string> })
    return new Response('')
  }))
  await db.insert(monitors).values({ name: 'Sitio de prueba', url: 'https://sitio.prueba', createdAt: MEDIANOCHE })
})
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); vi.unstubAllEnvs() })

describe('a qué hora avisa el sondeo de sitios', () => {
  it('un certificado por vencer espera a las 8 y no se repite', async () => {
    await sondear()
    expect(enviados).toHaveLength(1)
    expect(enviados[0]!.cuerpo).toContain('SSL de Sitio de prueba vence en 13d')
    expect(enviados[0]!.h['X-Delay']).toBe(LAS_OCHO)
    await sondear()
    expect(enviados).toHaveLength(1)
  })

  it('de día sale en el momento', async () => {
    vi.setSystemTime(new Date('2027-03-10T15:00:00Z'))
    await sondear()
    expect(enviados[0]!.h['X-Delay']).toBeUndefined()
  })

  it('una caída suena ya, aunque a la misma hora haya un certificado por vencer', async () => {
    red.arriba = false
    await sondear()
    expect(enviados).toHaveLength(1)
    expect(enviados[0]!.cuerpo).toMatch(/CAÍDO[\s\S]*SSL de Sitio de prueba/)
    expect(enviados[0]!.h['X-Delay']).toBeUndefined()
  })
})
