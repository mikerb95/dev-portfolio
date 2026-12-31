import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

// BD libsql en archivo temporal con el schema real (todas las migraciones).
vi.mock('../src/db', async () => {
  const { createClient } = await import('@libsql/client')
  const { drizzle } = await import('drizzle-orm/libsql')
  const { tmpdir } = await import('node:os')
  const { join } = await import('node:path')
  const schema = await import('../src/db/schema')
  const client = createClient({ url: `file:${join(tmpdir(), `vencimientos-${process.pid}-${Date.now()}.db`)}` })
  return { db: drizzle(client, { schema }), __client: client }
})

import { readdirSync, readFileSync } from 'node:fs'
import { eq, sql } from 'drizzle-orm'
import { db } from '../src/db'
import { appSettings, clients, invoices, projectServices } from '../src/db/schema'
import { correrChequeo } from '../src/lib/vencimientos/chequeo'
import { CLAVE_RDAP } from '../src/lib/vencimientos/db'

const DIA = 86_400_000
// Las 3 de la mañana en Bogotá, que es cuando corre el cron.
const AHORA = new Date('2027-03-10T08:00:00Z')
const enDias = (d: number) => new Date(Date.parse('2027-03-10T00:00:00Z') + d * DIA)

let rdap: Record<string, string | null> = {}
let ntfyResponde = 200
let enviados: { cuerpo: string; h: Record<string, string> }[] = []

beforeAll(async () => {
  for (const f of readdirSync('drizzle').filter((x) => x.endsWith('.sql')).sort())
    for (const s of readFileSync(`drizzle/${f}`, 'utf8').split('--> statement-breakpoint')) if (s.trim()) await db.run(sql.raw(s))
}, 60_000)

beforeEach(async () => {
  for (const t of [invoices, projectServices, appSettings, clients]) await db.delete(t)
  rdap = {}
  ntfyResponde = 200
  enviados = []
  vi.stubEnv('NTFY_TOPIC', 'tema-de-prueba')
  vi.stubEnv('NTFY_SERVER', 'https://avisos.prueba')
  vi.stubEnv('RESEND_API_KEY', '')
  vi.stubGlobal('fetch', vi.fn(async (url: string, init?: RequestInit) => {
    if (url.startsWith('https://rdap.org/domain/')) {
      const fecha = rdap[url.split('/').pop()!]
      if (!fecha) return new Response('', { status: 404 })
      return new Response(JSON.stringify({ events: [{ eventAction: 'expiration', eventDate: fecha }], status: ['active'], entities: [{ roles: ['registrar'], vcardArray: ['vcard', [['fn', {}, 'text', 'Registrador Ficticio Inc.']]] }] }))
    }
    enviados.push({ cuerpo: String(init?.body), h: init?.headers as Record<string, string> })
    return new Response('', { status: ntfyResponde })
  }))
})
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs() })

const dominio = async (vence: Date | null, x: Record<string, unknown> = {}) =>
  (await db.insert(projectServices).values({ name: 'ejemplo.com', category: 'domain', billingCycle: 'annual', renewalDate: vence, createdAt: AHORA, ...x }).returning())[0]!
const marcas = async () => Object.fromEntries((await db.select().from(appSettings)).filter((a) => a.key !== CLAVE_RDAP).map((a) => [a.key, a.value]))

describe('chequeo diario', () => {
  it('si el dominio ya se renovó, corrige la fecha y no avisa', async () => {
    const d = await dominio(enDias(5))
    await db.insert(appSettings).values({ key: `domain_alert:${d.id}`, value: 'critical' })
    rdap['ejemplo.com'] = '2028-03-15T10:00:00Z'
    const r = await correrChequeo(false, AHORA)
    expect(r).toMatchObject({ notified: 0, dominios: { consultados: 1, corregidos: 1, sinRespuesta: 0 } })
    expect(enviados).toHaveLength(0)
    expect((await db.select().from(projectServices).where(eq(projectServices.id, d.id)))[0]!.renewalDate!.toISOString()).toBe('2028-03-15T10:00:00.000Z')
    expect(await marcas()).toEqual({})
    const [fila] = await db.select().from(appSettings).where(eq(appSettings.key, CLAVE_RDAP))
    expect(JSON.parse(fila!.value!)[d.id]).toMatchObject({ registrador: 'Registrador Ficticio Inc.', antes: enDias(5).getTime() })
  })

  it('si el registro no responde, avisa con la fecha guardada, a las 8 y una sola vez', async () => {
    const d = await dominio(enDias(5))
    expect(await correrChequeo(false, AHORA)).toMatchObject({ notified: 1, dominios: { sinRespuesta: 1 } })
    expect(enviados[0]!.cuerpo).toBe('ejemplo.com vence en 5 días (15 mar)')
    expect(enviados[0]!.h).toMatchObject({ Priority: '5', 'X-Delay': String(Date.parse('2027-03-10T13:00:00Z') / 1000) })
    expect(await marcas()).toEqual({ [`domain_alert:${d.id}`]: 'critical' })
    expect((await correrChequeo(false, AHORA)).notified).toBe(0)
    expect(enviados).toHaveLength(1)
  })

  it('si el aviso no se pudo entregar, no lo da por enviado', async () => {
    await dominio(enDias(5))
    ntfyResponde = 500
    await correrChequeo(false, AHORA)
    expect(await marcas()).toEqual({})
    ntfyResponde = 200
    expect((await correrChequeo(false, new Date(AHORA.getTime() + DIA))).notified).toBe(1)
  })

  it('junta servicios, llaves y cuentas de cobro; la factura del portal no se repite', async () => {
    const [c] = await db.insert(clients).values({ name: 'Cliente Ficticio', createdAt: AHORA }).returning()
    await db.insert(projectServices).values([
      { name: 'Hosting anual', category: 'hosting', billingCycle: 'annual', autoRenew: false, renewalDate: enDias(12), createdAt: AHORA },
      { name: 'Cobro mensual', category: 'hosting', billingCycle: 'monthly', autoRenew: true, renewalDate: enDias(1), createdAt: AHORA },
      { name: 'de correo', category: 'token', billingCycle: 'free', renewalDate: enDias(3), createdAt: AHORA },
    ])
    const base = { clientId: c!.id, status: 'sent' as const, totalCents: 90_000_000, issuedAt: new Date(AHORA.getTime() - 41 * DIA), createdAt: AHORA }
    await db.insert(invoices).values([{ ...base, number: 'CC-2027-001', docType: 'cuenta_cobro' }, { ...base, number: 'INV-2027-001', docType: 'factura', dueAt: enDias(-4) }])
    expect((await correrChequeo(false, AHORA)).notified).toBe(3)
    expect(enviados).toHaveLength(1)
    expect(enviados[0]!.cuerpo.split('\n')).toEqual([
      'La cuenta CC-2027-001 lleva 41 días sin pagar',
      'La llave de correo caduca en 3 días (13 mar)',
      'Hosting anual vence en 12 días (22 mar)',
    ])
    expect(enviados[0]!.cuerpo).not.toMatch(/Ficticio|900/)
  })

  it('no toca las marcas de los certificados, que son de otra tarea', async () => {
    await db.insert(appSettings).values([{ key: 'ssl_alert:3', value: 'soon' }, { key: 'domain_alert:99', value: 'soon' }])
    await correrChequeo(false, AHORA)
    expect(await marcas()).toEqual({ 'ssl_alert:3': 'soon' })
  })

  it('el botón de probar siempre manda algo, sin esperar a las 8', async () => {
    await correrChequeo(true, AHORA)
    expect(enviados[0]!.h.Title).toBe('Prueba de avisos')
    expect(enviados[0]!.h['X-Delay']).toBeUndefined()
  })
})
