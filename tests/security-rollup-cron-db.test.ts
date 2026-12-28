import { describe, it, expect, beforeAll, beforeEach, afterEach, vi } from 'vitest'

// El cron de seguridad entero, contra libSQL en archivo temporal con las
// migraciones reales: lo que se prueba es que las piezas encajen (qué ventana
// lee, contra qué historia compara y qué aviso sale), no cada cálculo.
vi.mock('../src/db', async () => {
  const { createClient } = await import('@libsql/client')
  const { drizzle } = await import('drizzle-orm/libsql')
  const { tmpdir } = await import('node:os')
  const { join } = await import('node:path')
  const schema = await import('../src/db/schema')
  const file = join(tmpdir(), `rollup-cron-test-${process.pid}-${Date.now()}.db`)
  const client = createClient({ url: `file:${file}` })
  return { db: drizzle(client, { schema }), __client: client }
})
vi.mock('auth-astro/server', () => ({ getSession: async () => null }))
vi.mock('@vercel/functions', () => ({ waitUntil: vi.fn() }))
const sendPush = vi.fn(async (_t: string, _c: string, _o?: unknown) => ({ ok: true }))
vi.mock('../src/lib/notify', () => ({ sendPush, sendEmail: vi.fn(async () => ({ ok: true })) }))

const { GET } = await import('../src/pages/api/cron/security-rollup')

let client: { execute: (q: string | { sql: string; args: unknown[] }) => Promise<{ rows: Record<string, unknown>[] }> }
const HORA = 3_600_000
// A y 20 de la hora: con la hora cerrada, un ataque que empezó a y 5 no existía.
const NOW = Date.UTC(2026, 11, 28, 14, 20)
const seg = (ms: number) => Math.floor(ms / 1000)

beforeAll(async () => {
  const mod = (await import('../src/db')) as unknown as { db: unknown; __client: typeof client }
  client = mod.__client
  const { migrate } = await import('drizzle-orm/libsql/migrator')
  const { join } = await import('node:path')
  await migrate(mod.db as Parameters<typeof migrate>[0], { migrationsFolder: join(__dirname, '..', 'drizzle') })
})

beforeEach(async () => {
  vi.useFakeTimers({ now: NOW, toFake: ['Date'] })
  vi.stubEnv('CRON_SECRET', 'secreto-de-prueba')
  for (const t of ['security_events', 'security_rollups', 'security_anomalies', 'blocked_ips']) await client.execute(`DELETE FROM ${t}`)
  sendPush.mockClear()
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllEnvs()
})

const evento = (atMs: number, hits: number, o: { ip?: string; category?: string; path?: string } = {}) =>
  client.execute({
    sql: `INSERT INTO security_events (at, ip, path, category, severity, rule_id, hits) VALUES (?, ?, ?, ?, 'medium', 'x', ?)`,
    args: [seg(atMs), o.ip ?? '203.0.113.5', o.path ?? '/buscar', o.category ?? 'injection', hits],
  })
/** Diez días tranquilos: algo de reconocimiento cada tarde, nunca inyección. */
const historiaTranquila = async () => {
  for (let d = 1; d <= 10; d++) {
    await client.execute({
      sql: `INSERT INTO security_rollups (bucket, at, category, count, unique_ips, top_path) VALUES ('hour', ?, 'recon_cms', ?, 1, '/buscar')`,
      args: [seg(Date.UTC(2026, 11, 28 - d, 13)), 2 + (d % 3)],
    })
  }
}
const correr = async () => {
  const request = new Request('https://codebymike.net/api/cron/security-rollup', { headers: { authorization: 'Bearer secreto-de-prueba' } })
  const r = await GET({ request } as Parameters<typeof GET>[0])
  expect(r.status).toBe(200)
  return r.json() as Promise<{ anomalies: number }>
}

describe('cron security-rollup', () => {
  it('avisa de un ataque que empezó hace 15 minutos, de una categoría nunca vista', async () => {
    await historiaTranquila()
    await evento(NOW - 15 * 60_000, 120)
    expect((await correr()).anomalies).toBe(1)
    expect(sendPush).toHaveBeenCalledOnce()
    expect(sendPush.mock.calls[0]![1]).toContain("120 eventos 'injection'")
  })

  it('no lo repite en la corrida siguiente, pero sí avisa de otro tipo de ataque', async () => {
    await historiaTranquila()
    await evento(NOW - 15 * 60_000, 120)
    await correr()
    vi.setSystemTime(NOW + 15 * 60_000)
    expect((await correr()).anomalies).toBe(0)
    await evento(NOW + 10 * 60_000, 60, { category: 'bad_bot' })
    expect((await correr()).anomalies).toBe(1)
    expect(sendPush.mock.calls.at(-1)![1]).toContain("'bad_bot'")
  })

  it('una hora como cualquier otra no avisa', async () => {
    await historiaTranquila()
    await evento(NOW - 15 * 60_000, 8, { category: 'recon_cms' })
    expect((await correr()).anomalies).toBe(0)
    expect(sendPush).not.toHaveBeenCalled()
  })

  it('un escáner ya bloqueado que sigue insistiendo tampoco', async () => {
    await historiaTranquila()
    await evento(NOW - 15 * 60_000, 900, { category: 'blocklist', path: '/lo-que-sea' })
    expect((await correr()).anomalies).toBe(0)
  })

  it('sigue guardando el rollup de la hora cerrada', async () => {
    await evento(NOW - HORA, 7)
    await correr()
    const { rows } = await client.execute(`SELECT at, count FROM security_rollups WHERE bucket = 'hour'`)
    expect(rows).toEqual([{ at: seg(Date.UTC(2026, 11, 28, 13)), count: 7 }])
  })

  it('el historial se lee con el índice, no recorriendo la tabla', async () => {
    const { rows } = await client.execute(
      `EXPLAIN QUERY PLAN SELECT category FROM security_rollups WHERE bucket = 'hour' AND at >= 1 AND at < 2`
    )
    expect(String(rows[0]!.detail)).toContain('security_rollups_bucket_at_idx')
  })
})
