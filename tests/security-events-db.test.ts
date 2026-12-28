import { describe, it, expect, beforeAll, beforeEach, afterEach, vi } from 'vitest'

// Cuántas escrituras cuesta una ráfaga y qué queda en la tabla, contra libSQL en
// archivo temporal. Turso factura escrituras: un escáner de 500 rutas no puede
// convertirse en 500 escrituras, que sería pagar por ser atacado.
vi.mock('../src/db', async () => {
  const { createClient } = await import('@libsql/client')
  const { drizzle } = await import('drizzle-orm/libsql')
  const { tmpdir } = await import('node:os')
  const { join } = await import('node:path')
  const schema = await import('../src/db/schema')
  const file = join(tmpdir(), `eventos-test-${process.pid}-${Date.now()}.db`)
  const client = createClient({ url: `file:${file}` })
  const sentencias: string[] = []
  const db = drizzle(client, { schema, logger: { logQuery: (q: string) => void sentencias.push(q) } })
  return { db, __client: client, __sentencias: sentencias }
})
const waitUntil = vi.fn()
vi.mock('@vercel/functions', () => ({ waitUntil }))

const { recordSecurityEvent, _resetDedupe } = await import('../src/lib/security/events')
const { huellaDeRed } = await import('../src/lib/security/huella')

type Fila = Record<string, unknown>
let client: { execute: (sql: string) => Promise<{ rows: Fila[] }> }
let sentencias: string[]

beforeAll(async () => {
  const mod = (await import('../src/db')) as unknown as { __client: typeof client; __sentencias: string[] }
  client = mod.__client
  sentencias = mod.__sentencias
  await client.execute(`CREATE TABLE security_events (
    id integer PRIMARY KEY AUTOINCREMENT NOT NULL, at integer NOT NULL, ip text, ip_hash text, method text,
    path text NOT NULL, query text, user_agent text, country text, asn text, category text NOT NULL,
    severity text NOT NULL, action text DEFAULT 'logged' NOT NULL, status_code integer, rule_id text,
    hits integer DEFAULT 1 NOT NULL)`)
})

beforeEach(async () => {
  await client.execute('DELETE FROM security_events')
  _resetDedupe()
  sentencias.length = 0
  waitUntil.mockClear()
})
afterEach(() => vi.unstubAllEnvs())

const golpe = (path: string, over: { ip?: string; category?: string; ruleId?: string } = {}) =>
  recordSecurityEvent({
    ip: over.ip ?? '203.0.113.5',
    classification: { category: over.category ?? 'recon_cms', severity: 'medium', ruleId: over.ruleId ?? 'recon_cms.wordpress' },
    path,
  })
const filas = async () => (await client.execute('SELECT path, hits, ip_hash FROM security_events ORDER BY id')).rows
/** Espera las escrituras que la plataforma mantendría vivas tras responder. */
const terminar = () => Promise.all(waitUntil.mock.calls.map(([p]) => p as Promise<unknown>))

describe('ráfagas', () => {
  it('500 golpes simultáneos: una fila, dos escrituras y ningún golpe perdido', async () => {
    await Promise.all(Array.from({ length: 500 }, (_, i) => golpe(`/wp-${i}`)))
    await terminar()
    expect((await filas()).map((f) => Number(f.hits))).toEqual([500])
    expect(sentencias).toHaveLength(2)
  })

  it('quien registra con await no espera el cierre de la ventana', async () => {
    await golpe('/a')
    const t = performance.now()
    await golpe('/b')
    expect(performance.now() - t).toBeLessThan(300)
    await terminar()
  })

  it('un golpe suelto cuesta una sola escritura', async () => {
    await golpe('/a')
    await terminar()
    expect(sentencias).toHaveLength(1)
  })

  it('otro origen u otra regla abren su propia fila; otra dirección del mismo /64, no', async () => {
    await golpe('/a')
    await golpe('/a', { ip: '203.0.113.6' })
    await golpe('/a', { ruleId: 'injection' })
    await golpe('/a', { ip: '2001:db8:1:2::1' })
    await golpe('/a', { ip: '2001:db8:1:2::2' })
    await terminar()
    expect((await filas()).map((f) => Number(f.hits))).toEqual([1, 1, 1, 2])
  })
})

describe('auditoría', () => {
  it('dos acciones en el mismo segundo dejan dos rastros con su ruta', async () => {
    await golpe('/api/admin/services/1/secrets', { category: 'admin_action', ruleId: 'vault.revealed' })
    await golpe('/api/admin/services/2/secrets', { category: 'admin_action', ruleId: 'vault.revealed' })
    expect((await filas()).map((f) => f.path)).toEqual(['/api/admin/services/1/secrets', '/api/admin/services/2/secrets'])
  })
})

describe('garantías', () => {
  it('registrar mantiene viva la función aunque quien llama no espere', () => {
    void golpe('/a')
    expect(waitUntil).toHaveBeenCalledOnce()
  })

  it('fail-open: si la base falla no lanza, y los golpes de la ráfaga se recuperan después', async () => {
    await client.execute('ALTER TABLE security_events RENAME TO fuera')
    await expect(golpe('/a')).resolves.toBeUndefined()
    await client.execute('ALTER TABLE fuera RENAME TO security_events')
    await golpe('/b')
    await golpe('/c')
    await terminar()
    expect((await filas()).map((f) => Number(f.hits))).toEqual([2])
  })

  it('el hash lleva la sal del entorno, leída en el momento', async () => {
    vi.stubEnv('SECURITY_IP_SALT', '')
    const sinSal = huellaDeRed('203.0.113.5')
    vi.stubEnv('SECURITY_IP_SALT', 'sal-de-prueba')
    await golpe('/a')
    const [f] = await filas()
    expect(f!.ip_hash).toBe(huellaDeRed('203.0.113.5'))
    expect(f!.ip_hash).not.toBe(sinSal)
  })
})
