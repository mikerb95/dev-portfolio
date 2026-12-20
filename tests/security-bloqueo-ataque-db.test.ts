import { describe, it, expect, beforeAll, beforeEach, vi } from 'vitest'

// RF-614 contra libSQL en archivo temporal (nunca :memory:, ver CLAUDE.md):
// el upsert atómico de blocked_ips, la lectura de rutas previas en
// security_events y las IPs propias de admin_sessions.
vi.mock('../src/db', async () => {
  const { createClient } = await import('@libsql/client')
  const { drizzle } = await import('drizzle-orm/libsql')
  const { tmpdir } = await import('node:os')
  const { join } = await import('node:path')
  const schema = await import('../src/db/schema')
  const file = join(tmpdir(), `bloqueo-ataque-test-${process.pid}-${Date.now()}.db`)
  const client = createClient({ url: `file:${file}` })
  return { db: drizzle(client, { schema }), __client: client }
})
vi.mock('@vercel/functions', () => ({ waitUntil: vi.fn() }))

const { bloquearPorAtaque } = await import('../src/lib/security/bloqueo-ataque')
const { esIpPropia, invalidarIpsPropias, runAutoBlock } = await import('../src/lib/security/autoblock')
const { bloqueoVigente, invalidateBlocklistCache } = await import('../src/lib/security/blocklist')
const { TTL_PRIMERA_RUTA_SEC, TTL_SEGUNDA_RUTA_SEC } = await import('../src/lib/security/bloqueo-politica')

let client: { execute: (sql: string | { sql: string; args: unknown[] }) => Promise<{ rows: unknown[] }> }

beforeAll(async () => {
  const mod = (await import('../src/db')) as unknown as { __client: typeof client }
  client = mod.__client
  await client.execute(`CREATE TABLE security_events (
    id integer PRIMARY KEY AUTOINCREMENT NOT NULL, at integer NOT NULL, ip text, ip_hash text, method text,
    path text NOT NULL, query text, user_agent text, country text, asn text, category text NOT NULL,
    severity text NOT NULL, action text DEFAULT 'logged' NOT NULL, status_code integer, rule_id text,
    hits integer DEFAULT 1 NOT NULL)`)
  await client.execute(`CREATE TABLE blocked_ips (
    ip text PRIMARY KEY NOT NULL, reason text, rule_id text, hits integer NOT NULL DEFAULT 1,
    created_at integer NOT NULL, expires_at integer NOT NULL, source text NOT NULL DEFAULT 'auto')`)
  await client.execute(`CREATE TABLE admin_sessions (
    id text PRIMARY KEY NOT NULL, login text, user_agent text, ip text, first_seen integer, last_seen integer, revoked_at integer)`)
})

beforeEach(async () => {
  for (const t of ['security_events', 'blocked_ips', 'admin_sessions']) await client.execute(`DELETE FROM ${t}`)
  invalidateBlocklistCache()
  invalidarIpsPropias()
})

const IP = '203.0.113.50'
const NOW = new Date('2026-12-20T12:00:00Z')
const seg = (d: Date) => Math.floor(d.getTime() / 1000)

const evento = (path: string, o: { ip?: string; at?: Date; category?: string; severity?: string; ruleId?: string } = {}) =>
  client.execute({
    sql: `INSERT INTO security_events (at, ip, path, category, severity, rule_id) VALUES (?, ?, ?, ?, ?, ?)`,
    args: [seg(o.at ?? NOW), o.ip ?? IP, path, o.category ?? 'recon_cms', o.severity ?? 'medium', o.ruleId ?? 'recon_cms.wordpress'],
  })

const ttl = (r: { ttlSec: number } | null) => r?.ttlSec

describe('bloquearPorAtaque', () => {
  it('primera ruta de ataque: 24 h', async () => {
    const r = await bloquearPorAtaque({ ip: IP, ruta: '/wp-admin/install.php', ruleId: 'recon_cms.wordpress' }, NOW)
    expect(ttl(r)).toBe(TTL_PRIMERA_RUTA_SEC)
  })

  it('el evento del propio request (escrito en paralelo) no cuenta como segunda ruta', async () => {
    await evento('/wp-admin/install.php')
    const r = await bloquearPorAtaque({ ip: IP, ruta: '/wp-admin/install.php', ruleId: 'recon_cms.wordpress' }, NOW)
    expect(ttl(r)).toBe(TTL_PRIMERA_RUTA_SEC)
  })

  it('segunda ruta registrada antes: una semana', async () => {
    await evento('/.env', { category: 'secrets_probing', severity: 'high' })
    const r = await bloquearPorAtaque({ ip: IP, ruta: '/wp-login.php', ruleId: 'honeypot.exact' }, NOW)
    expect(ttl(r)).toBe(TTL_SEGUNDA_RUTA_SEC)
  })

  it('vuelve días después, con el bloqueo ya purgado, por otra ruta: una semana', async () => {
    await evento('/.env', { at: new Date(NOW.getTime() - 20 * 86_400_000) })
    const r = await bloquearPorAtaque({ ip: IP, ruta: '/xmlrpc.php', ruleId: 'honeypot.exact' }, NOW)
    expect(ttl(r)).toBe(TTL_SEGUNDA_RUTA_SEC)
  })

  it('escáner rápido: la segunda ruta antes de que se escriba el evento de la primera también da una semana', async () => {
    await bloquearPorAtaque({ ip: IP, ruta: '/wp-json/wp/v2/users', ruleId: 'recon_cms.wordpress' }, NOW)
    const r = await bloquearPorAtaque({ ip: IP, ruta: '/wp-json/wp/v2/users/me', ruleId: 'recon_cms.wordpress' }, NOW)
    expect(ttl(r)).toBe(TTL_SEGUNDA_RUTA_SEC)
  })

  it('la misma ruta repetida no escala', async () => {
    await bloquearPorAtaque({ ip: IP, ruta: '/xmlrpc.php', ruleId: 'honeypot.exact' }, NOW)
    const r = await bloquearPorAtaque({ ip: IP, ruta: '/xmlrpc.php', ruleId: 'honeypot.exact' }, NOW)
    expect(ttl(r)).toBe(TTL_PRIMERA_RUTA_SEC)
  })

  it('nunca acorta un bloqueo más largo que ya exista', async () => {
    const mes = seg(NOW) + 30 * 86_400
    await client.execute({
      sql: `INSERT INTO blocked_ips (ip, reason, rule_id, hits, created_at, expires_at, source) VALUES (?, 'ruta: /x', 'manual', 1, ?, ?, 'manual')`,
      args: [IP, seg(NOW), mes],
    })
    const r = await bloquearPorAtaque({ ip: IP, ruta: '/x', ruleId: 'recon_cms.wordpress' }, NOW)
    expect(r?.hasta.getTime()).toBe(mes * 1000)
  })

  it('lo que pidió otra página (severidad baja o honeypot.navegador) no cuenta como ruta previa', async () => {
    await evento('/.env', { severity: 'low', category: 'secrets_probing' })
    await evento('/wp-login.php', { category: 'honeypot', ruleId: 'honeypot.navegador' })
    const r = await bloquearPorAtaque({ ip: IP, ruta: '/xmlrpc.php', ruleId: 'honeypot.exact' }, NOW)
    expect(ttl(r)).toBe(TTL_PRIMERA_RUTA_SEC)
  })

  it('las rutas de otra IP no cuentan', async () => {
    await evento('/.env', { ip: '198.51.100.1' })
    const r = await bloquearPorAtaque({ ip: IP, ruta: '/xmlrpc.php', ruleId: 'honeypot.exact' }, NOW)
    expect(ttl(r)).toBe(TTL_PRIMERA_RUTA_SEC)
  })

  it('el middleware ve el bloqueo al instante (sin esperar la caché)', async () => {
    const ahora = new Date()
    expect(await bloqueoVigente(IP)).toBeNull()
    await bloquearPorAtaque({ ip: IP, ruta: '/.env', ruleId: 'secrets_probing.dotfiles' }, ahora)
    const v = await bloqueoVigente(IP)
    expect(v).not.toBeNull()
    expect(Math.abs((v!.getTime() - ahora.getTime()) / 1000 - TTL_PRIMERA_RUTA_SEC)).toBeLessThanOrEqual(1)
  })
})

describe('IPs propias', () => {
  const sesion = (id: string, ip: string, lastSeenDiasAtras: number, revocada: boolean) =>
    client.execute({
      sql: `INSERT INTO admin_sessions (id, ip, last_seen, revoked_at) VALUES (?, ?, ?, ?)`,
      args: [id, ip, seg(new Date()) - lastSeenDiasAtras * 86_400, revocada ? seg(new Date()) : null],
    })

  it('una sesión revocada por inactividad sigue protegiendo su IP 30 días', async () => {
    await sesion('a', '192.0.2.10', 10, true)
    expect(await esIpPropia('192.0.2.10')).toBe(true)
  })

  it('pasados 30 días sin uso, la IP deja de ser mía', async () => {
    await sesion('a', '192.0.2.10', 40, true)
    expect(await esIpPropia('192.0.2.10')).toBe(false)
  })

  it('en IPv6, toda la red /64 de mi sesión cuenta como mía', async () => {
    await sesion('a', '2800:e2:1a80:1234::abcd', 1, false)
    expect(await esIpPropia('2800:e2:1a80:1234:9999:8888:7777:6666')).toBe(true)
    expect(await esIpPropia('2800:e2:1a80:9999::1')).toBe(false)
  })

  it('el cron de respaldo tampoco bloquea mis IPs', async () => {
    await sesion('a', '192.0.2.10', 1, false)
    // Una web ajena me hizo pedir rutas de ataque: ráfaga de severidad alta.
    for (let i = 0; i < 10; i++) {
      await evento(`/.env${i}`, { ip: '192.0.2.10', at: new Date(), category: 'secrets_probing', severity: 'high' })
    }
    await evento('/.env', { ip: '198.51.100.2', at: new Date(), category: 'honeypot', severity: 'critical', ruleId: 'honeypot.exact' })
    await runAutoBlock()
    const { rows } = await client.execute('SELECT ip FROM blocked_ips')
    expect(rows.map((r) => (r as { ip: string }).ip)).toEqual(['198.51.100.2'])
  })
})
