import { describe, it, expect, beforeAll, beforeEach, vi } from 'vitest'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

// Recepción de avisos de otros proyectos, con los handlers reales y libSQL en
// archivo temporal. Lo que importa: que nadie avise en nombre de otro, que un
// reintento no suene dos veces y que lo que sobra no quede guardado.
vi.mock('../src/db', async () => {
  const { createClient } = await import('@libsql/client')
  const { drizzle } = await import('drizzle-orm/libsql')
  const { tmpdir } = await import('node:os')
  const schema = await import('../src/db/schema')
  const client = createClient({ url: `file:${join(tmpdir(), `siem-ingesta-${process.pid}-${Date.now()}.db`)}` })
  return { db: drizzle(client, { schema }), __client: client }
})
vi.mock('../src/lib/security/events', () => ({ recordSecurityEvent: vi.fn(async () => {}), recordAdminEvent: vi.fn(async () => {}) }))
vi.mock('../src/lib/notify', () => ({ sendPush: vi.fn(async () => ({ channel: 'push', ok: true })) }))

import { POST as ingesta } from '../src/pages/api/security/ingest'
import { POST as emitir, PATCH as pausar } from '../src/pages/api/admin/security/sitios'
import { firmarLote } from '../src/lib/computo/firma'
import { isEncrypted } from '../src/lib/crypto'
import { recordAdminEvent, recordSecurityEvent } from '../src/lib/security/events'
import { sendPush } from '../src/lib/notify'
import { TIPOS_DE_AVISO } from '../src/lib/security/reporte'
import { esRutaDeMaquina } from '../src/lib/security/bloqueo-politica'

let client: { execute: (sql: string) => Promise<{ rows: Record<string, unknown>[] }>; executeMultiple: (sql: string) => Promise<void> }
const filas = async (tabla: string) => (await client.execute(`SELECT * FROM ${tabla}`)).rows

const admin = async (handler: typeof emitir, method: string, cuerpo: unknown) => {
  const request = new Request('https://panel.test/api/admin/security/sitios', { method, body: JSON.stringify(cuerpo) })
  const res = await handler({ request } as Parameters<typeof emitir>[0])
  return { status: res.status, ...(await res.json()) }
}

let n = 0
const aviso = (extra: Record<string, unknown> = {}) => ({
  id: `aviso-${String(++n).padStart(8, '0')}`, tipo: 'fuerza_bruta', gravedad: 'alta', hora: new Date().toISOString(), ...extra,
})
async function enviar(cuerpo: unknown, secreto: string, { slug = 'acme', hora = Date.now(), firma }: { slug?: string; hora?: number; firma?: string } = {}) {
  const body = typeof cuerpo === 'string' ? cuerpo : JSON.stringify(cuerpo)
  const request = new Request('https://codebymike.test/api/security/ingest', {
    method: 'POST',
    headers: { 'x-siem-project': slug, 'x-siem-timestamp': String(hora), 'x-siem-signature': firma ?? firmarLote(hora, body, secreto) },
    body,
  })
  const res = await ingesta({ request, clientAddress: '203.0.113.9' } as Parameters<typeof ingesta>[0])
  return { status: res.status, ...(await res.json()) }
}

let clave = ''
beforeAll(async () => {
  vi.stubEnv('ENCRYPTION_KEY', 'ef'.repeat(32))
  client = ((await import('../src/db')) as unknown as { __client: typeof client }).__client
  await client.execute('CREATE TABLE projects (id integer PRIMARY KEY, slug text NOT NULL UNIQUE, title text NOT NULL)')
  await client.execute(`INSERT INTO projects VALUES (1, 'acme', 'Acme'), (2, 'globex', 'Globex')`)
  // La migración real y no un CREATE TABLE a mano: así también se prueba el SQL.
  const dir = join(process.cwd(), 'drizzle')
  const sql = readFileSync(join(dir, readdirSync(dir).find((f) => f.startsWith('0053_'))!), 'utf8')
  await client.executeMultiple(sql.replaceAll('--> statement-breakpoint', ''))
})
beforeEach(async () => {
  await client.execute('DELETE FROM security_reports')
  await client.execute('DELETE FROM security_sites')
  vi.clearAllMocks()
  clave = (await admin(emitir, 'POST', { projectId: 1 })).secreto
})

describe('clave de un proyecto', () => {
  it('se guarda cifrada, solo sale al emitirla y deja rastro', async () => {
    const [sitio] = await filas('security_sites')
    expect(isEncrypted(String(sitio.secret))).toBe(true)
    expect(String(sitio.secret)).not.toContain(clave)
    expect(clave).toMatch(/^[0-9a-f]{64}$/)
    expect(recordAdminEvent).toHaveBeenCalledWith(expect.anything(), 'sitio.clave_emitida', expect.anything())
  })
  it('al rotarla, la anterior deja de valer', async () => {
    const nueva = (await admin(emitir, 'POST', { projectId: 1 })).secreto
    expect((await enviar(aviso(), clave)).status).toBe(401)
    expect((await enviar(aviso(), nueva)).status).toBe(200)
  })
  it('en pausa no recibe nada, y al reanudar sigue la misma clave', async () => {
    await admin(pausar, 'PATCH', { projectId: 1, activo: false })
    expect((await enviar(aviso(), clave)).status).toBe(401)
    await admin(pausar, 'PATCH', { projectId: 1, activo: true })
    expect((await enviar(aviso(), clave)).status).toBe(200)
  })
  it('rechaza proyectos que no existen', async () => {
    expect((await admin(emitir, 'POST', { projectId: 99 })).status).toBe(404)
    expect((await admin(emitir, 'POST', { projectId: 'x' })).status).toBe(400)
    expect((await admin(pausar, 'PATCH', { projectId: 2, activo: true })).status).toBe(404)
  })
})

describe('recepción de avisos', () => {
  it('guarda el aviso y me avisa una vez, aunque el proyecto reintente', async () => {
    const a = aviso({ gravedad: 'critica' })
    expect(await enviar(a, clave)).toMatchObject({ status: 200, duplicado: false })
    expect(await enviar(a, clave)).toMatchObject({ status: 200, duplicado: true })
    expect(await filas('security_reports')).toHaveLength(1)
    expect(sendPush).toHaveBeenCalledTimes(1)
    expect(vi.mocked(sendPush).mock.calls[0]).toMatchObject(['Seguridad: Acme', 'Adivinando contraseñas (crítico).', { priority: 5 }])
  })

  it('lo que mande de más no queda en ninguna parte', async () => {
    await enviar(aviso({ ip: '198.51.100.7', ruta: '/api/client?cedula=1032456789', detalle: 'Ana Pérez' }), clave)
    const escrito = JSON.stringify([await filas('security_reports'), vi.mocked(sendPush).mock.calls])
    expect(escrito).toContain('fuerza_bruta')
    expect(escrito).not.toMatch(/198\.51|1032456789|Ana|api\/client/)
  })

  it('nadie avisa en nombre de otro: mismo 401 para todo', async () => {
    const otra = (await admin(emitir, 'POST', { projectId: 2 })).secreto
    const a = aviso()
    const intentos = [
      await enviar(a, otra), // firma de otro proyecto
      await enviar(a, clave, { slug: 'no-existe' }),
      await enviar(a, clave, { hora: Date.now() - 6 * 60_000 }), // repetición vieja
      await enviar(a, clave, { firma: 'f'.repeat(64) }),
    ]
    for (const r of intentos) expect(r).toEqual({ status: 401, error: 'no autorizado' })
    expect(recordSecurityEvent).toHaveBeenCalledTimes(4)
    expect(sendPush).not.toHaveBeenCalled()
    // El mismo id desde dos proyectos son dos avisos.
    await enviar(a, clave)
    await enviar(a, otra, { slug: 'globex' })
    expect(await filas('security_reports')).toHaveLength(2)
  })

  it('rechaza avisos mal formados y cuerpos grandes', async () => {
    const malos = [
      '{', 'null', aviso({ tipo: 'otro' }), aviso({ tipo: 'toString' }), aviso({ gravedad: 'baja' }), aviso({ id: 'a b' }),
      aviso({ hora: 'ayer' }), aviso({ hora: new Date(Date.now() - 3 * 86_400_000).toISOString() }),
      aviso({ hora: new Date(Date.now() + 3_600_000).toISOString() }),
    ]
    for (const m of malos) expect((await enviar(m, clave)).status, JSON.stringify(m)).toBe(400)
    expect((await enviar(aviso({ x: 'y'.repeat(3000) }), clave)).status).toBe(413)
    expect(await filas('security_reports')).toEqual([])
  })

  it('un proyecto bajo ataque no puede llenarme el celular', async () => {
    const estados: number[] = []
    for (let i = 0; i < 22; i++) estados.push((await enviar(aviso(), clave)).status)
    expect(estados.filter((e) => e === 200)).toHaveLength(20)
    expect(estados.slice(20)).toEqual([429, 429])
    expect(sendPush).toHaveBeenCalledTimes(20)
  })

  it('si falla este lado contesta 503, para que el proyecto reintente', async () => {
    await client.execute('ALTER TABLE security_reports RENAME TO fuera')
    vi.spyOn(console, 'error').mockImplementation(() => {})
    expect((await enviar(aviso(), clave)).status).toBe(503)
    await client.execute('ALTER TABLE fuera RENAME TO security_reports')
  })

  it('un proyecto con la IP bloqueada por error puede seguir avisando', () => {
    expect(esRutaDeMaquina('/api/security/ingest')).toBe(true)
  })

  it('conoce los seis tipos que manda el sensor', () => {
    expect(Object.keys(TIPOS_DE_AVISO).sort()).toEqual(['abuso', 'acceso_sospechoso', 'enumeracion', 'fuerza_bruta', 'inyeccion', 'sondeo'])
  })
})
