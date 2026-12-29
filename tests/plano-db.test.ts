import { describe, it, expect, afterEach, beforeAll, beforeEach, vi } from 'vitest'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

// Flujo completo de Plano contra libSQL en archivo temporal (no :memory:, que
// no comparte tablas entre conexiones). Las tablas salen de las migraciones
// REALES de drizzle/, así la prueba falla si el schema y el código se separan.
vi.mock('../src/db', async () => {
  const { createClient } = await import('@libsql/client')
  const { drizzle } = await import('drizzle-orm/libsql')
  const { tmpdir } = await import('node:os')
  const { join: j } = await import('node:path')
  const schema = await import('../src/db/schema')
  const file = j(tmpdir(), `plano-test-${process.pid}-${Date.now()}.db`)
  const client = createClient({ url: `file:${file}` })
  return { db: drizzle(client, { schema }), __client: client }
})

// Efectos externos: ni push ni correo en pruebas.
vi.mock('../src/lib/notify', () => ({ sendPush: vi.fn().mockResolvedValue({ ok: true }), sendEmail: vi.fn().mockResolvedValue({ ok: true }) }))
vi.mock('../src/lib/email', () => ({
  SITE_URL: 'https://codebymike.net',
  sendInvitationEmail: vi.fn().mockResolvedValue({ ok: true }),
  sendResetEmail: vi.fn().mockResolvedValue({ ok: true }),
}))

import { db } from '../src/db'
import { appSettings, clients, invoiceItems, invoices, payments, projectMilestones, projects, propuestas, securityEvents } from '../src/db/schema'
import { eq, sql } from 'drizzle-orm'
import { sendInvitationEmail } from '../src/lib/email'
import { sendPush } from '../src/lib/notify'
import { applyGatewayEvent } from '../src/lib/payments'
import { aceptar, anticipo, simular } from '../src/lib/plano/aceptacion'
import { convertir, convertirPorReferencia } from '../src/lib/plano/conversion'
import { congelarDesdeConfig, crearPropuesta, hoyCO, marcarEnviada, propuesta, versiones } from '../src/lib/plano/db'
import { normalizarConfig } from '../src/lib/plano/propuesta'
import { CONTACTO_DEFAULT } from '../src/lib/plano/contacto'
import { POST } from '../src/pages/api/admin/plano/index'

beforeAll(async () => {
  const mod = (await import('../src/db')) as unknown as { __client: { execute: (s: string) => Promise<unknown> } }
  const dir = join(process.cwd(), 'drizzle')
  for (const f of readdirSync(dir).filter((x) => x.endsWith('.sql')).sort()) {
    for (const stmt of readFileSync(join(dir, f), 'utf8').split('--> statement-breakpoint')) {
      if (stmt.trim()) await mod.__client.execute(stmt)
    }
  }
})

function config(titulo = 'Tienda de La Espiga', correo = 'laura@example.com', extra: Record<string, unknown> = {}) {
  return normalizarConfig(
    {
      titulo,
      cliente: { nombre: 'Laura Gómez', tipo: 'persona', correo, telefono: '3001112233', documento: '1020304050' },
      base: 'negocio',
      lineas: [{ id: 'descubrimiento' }, { id: 'tienda', prioridad: 'esencial' }, { id: 'pagos', prioridad: 'esencial' }, { id: 'reportes', prioridad: 'extra' }, { id: 'entrega' }],
      perillas: { version: true, planPago: true, lineas: ['reportes'] },
      contacto: { ...CONTACTO_DEFAULT, contacto: { nombre: 'Laura Gómez', rol: 'Dueña', telefono: '3001112233', correo } },
      fechaInicio: hoyCO(),
      ...extra,
    },
    hoyCO(),
  )
}

describe('Plano de punta a punta', () => {
  let id = 0

  it('congela versiones sin duplicar las idénticas', async () => {
    const p = await crearPropuesta(config())
    id = p.id
    const a = await congelarDesdeConfig(p, config(), 'panel')
    const b = await congelarDesdeConfig(p, config(), 'panel')
    expect(a.version.version).toBe(1)
    expect(b.version.version).toBe(1)
    expect(await versiones(id)).toHaveLength(1)
    const fila = await propuesta(id)
    expect(fila!.precio).toBe(a.snapshot.precio)
  })

  it('simula lo que el cliente elige desde la versión enviada', async () => {
    await marcarEnviada(id)
    const p = (await propuesta(id))!
    const sin = await simular(p, {})
    const con = await simular(p, { lineas: { reportes: true } })
    expect(con!.precio).toBeGreaterThan(sin!.precio)
    // Una perilla que Mike no habilitó no cambia nada.
    const tienda = await simular(p, { lineas: { tienda: false } })
    expect(tienda!.precio).toBe(sin!.precio)
  })

  it('no acepta si el precio que vio el cliente no cuadra', async () => {
    const p = (await propuesta(id))!
    const r = await aceptar(p, { lineas: { reportes: true } }, { nombre: 'Laura Gómez', documento: '1020304050', precioVisto: 1 })
    expect(r.ok).toBe(false)
    expect((await propuesta(id))!.estado).toBe('enviada')
  })

  it('acepta con constancia y congela la versión del cliente', async () => {
    const p = (await propuesta(id))!
    const s = await simular(p, { lineas: { reportes: true } })
    const r = await aceptar(p, { lineas: { reportes: true } }, { nombre: 'Laura Gómez', documento: '1020304050', precioVisto: s!.plan.total })
    expect(r.ok).toBe(true)
    const fila = (await propuesta(id))!
    expect(fila.estado).toBe('aceptada')
    expect(fila.aceptadaVersion).toBe(2)
    expect(fila.aceptacionHuella).toMatch(/^[0-9a-f]{64}$/)
    // Una segunda aceptación no vuelve a transicionar.
    const otra = await aceptar(fila, {}, { nombre: 'Otra Persona', documento: '999999', precioVisto: s!.plan.total })
    expect(otra.ok).toBe(false)
  })

  it('el anticipo es idempotente', async () => {
    const p = (await propuesta(id))!
    const a = await anticipo(p)
    const b = await anticipo((await propuesta(id))!)
    if ('error' in a || 'error' in b) throw new Error('no se generó el anticipo')
    expect(a.payment.id).toBe(b.payment.id)
    expect(a.payment.amountCents).toBe(a.monto * 100)
    const [pago] = await db.select().from(payments).where(eq(payments.id, a.payment.id))
    expect(pago.source).toBe('propuesta')
  })

  it('al aprobarse el anticipo crea cliente, proyecto, hitos y cuentas de cobro, una sola vez', async () => {
    const p = (await propuesta(id))!
    const [pago] = await db.select().from(payments).where(eq(payments.id, p.anticipoPaymentId!))
    await applyGatewayEvent({ provider: 'mock', type: 'transaction.updated', reference: pago.reference, gatewayTxId: 'tx1', status: 'pending' })
    await applyGatewayEvent({ provider: 'mock', type: 'transaction.updated', reference: pago.reference, gatewayTxId: 'tx1', status: 'approved' })
    const r1 = await convertirPorReferencia(pago.reference)
    const r2 = await convertirPorReferencia(pago.reference)
    expect(r1.convertida).toBe(true)
    expect(r2.convertida).toBe(false)

    const fila = (await propuesta(id))!
    expect(fila.estado).toBe('convertida')
    expect(fila.projectId).toBe(r1.projectId)
    const [cli] = await db.select().from(clients).where(eq(clients.id, fila.clientId!))
    expect(cli.email).toBe('laura@example.com')
    expect(cli.portalEnabled).toBe(true)
    expect(await db.select().from(projects)).toHaveLength(1)
    const hitos = await db.select().from(projectMilestones).where(eq(projectMilestones.projectId, fila.projectId!))
    expect(hitos.map((h) => h.title)).toContain('Publicación')
    const cuentas = await db.select().from(invoices).where(eq(invoices.projectId, fila.projectId!))
    expect(cuentas.length).toBeGreaterThan(0)
    expect(cuentas.every((c) => c.docType === 'cuenta_cobro' && c.status === 'draft')).toBe(true)
    const [pagoFinal] = await db.select().from(propuestas).where(eq(propuestas.id, id))
    expect(pagoFinal.clientId).toBe(cli.id)
  })
})

describe('cuando algo falla al crear el proyecto', () => {
  /** Una propuesta ya aceptada, lista para convertirse. */
  async function aceptada(titulo: string, correo: string, extra: Record<string, unknown> = {}) {
    const c = config(titulo, correo, extra)
    const p = await crearPropuesta(c)
    await congelarDesdeConfig(p, c, 'panel')
    await marcarEnviada(p.id)
    const enviada = (await propuesta(p.id))!
    const vista = await simular(enviada, {})
    const r = await aceptar(enviada, {}, { nombre: 'Laura Gómez', documento: '1020304050', precioVisto: vista!.plan.total })
    if (!r.ok) throw new Error(r.error)
    vi.clearAllMocks()
    return p.id
  }

  /** El anticipo se paga por la pasarela y queda aprobado, sin convertir todavía. */
  async function pagarAnticipo(id: number): Promise<string> {
    const a = await anticipo((await propuesta(id))!)
    if ('error' in a) throw new Error(a.error)
    for (const status of ['pending', 'approved'] as const) {
      await applyGatewayEvent({ provider: 'mock', type: 'transaction.updated', reference: a.payment.reference, gatewayTxId: `tx-${id}`, status })
    }
    return a.payment.reference
  }

  const cuantas = async () => ({
    clientes: (await db.select().from(clients)).length,
    proyectos: (await db.select().from(projects)).length,
    hitos: (await db.select().from(projectMilestones)).length,
    cuentas: (await db.select().from(invoices)).length,
    lineas: (await db.select().from(invoiceItems)).length,
  })

  // Falla en el ÚLTIMO paso de la creación, con todo lo demás ya escrito.
  const romper = () => db.run(sql`CREATE TRIGGER falla_simulada BEFORE INSERT ON invoice_items BEGIN SELECT RAISE(ABORT, 'falla simulada'); END`)
  const arreglar = () => db.run(sql`DROP TRIGGER IF EXISTS falla_simulada`)

  const llamar = async (id: number) => {
    const url = new URL('https://codebymike.net/api/admin/plano?action=convert')
    const request = new Request(url, { method: 'POST', body: JSON.stringify({ id }) })
    const res = await (POST as unknown as (ctx: unknown) => Promise<Response>)({ request, url })
    return { status: res.status, datos: await res.json() }
  }

  beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })
  afterEach(async () => {
    await arreglar()
    vi.restoreAllMocks()
  })

  it('no deja nada a medias, le avisa a Mike sin datos del cliente y el botón lo completa', async () => {
    const id = await aceptada('Página de Panadería Sur', 'sur@example.com')
    const reference = await pagarAnticipo(id)
    const antes = await cuantas()
    await romper()

    const r = await convertirPorReferencia(reference)
    expect(r).toEqual({ convertida: false, motivo: expect.stringContaining('falla simulada') })
    expect(await cuantas()).toEqual(antes)
    expect((await propuesta(id))!).toMatchObject({ estado: 'aceptada', projectId: null, clientId: null })
    expect(sendInvitationEmail).not.toHaveBeenCalled()

    expect(sendPush).toHaveBeenCalledTimes(1)
    const [titulo, mensaje, opciones] = vi.mocked(sendPush).mock.calls[0]!
    expect(titulo).toMatch(/proyecto no se creó/)
    expect(opciones.click).toBe(`https://codebymike.net/admin/plano/${id}`)
    const registrado = JSON.stringify([titulo, mensaje, vi.mocked(console.error).mock.calls, r])
    for (const dato of ['sur@example.com', '3001112233', '1020304050', 'Failed query']) expect(registrado).not.toContain(dato)

    // Con la base sana, el botón parte de cero: antes chocaba por el slug.
    await arreglar()
    vi.mocked(sendPush).mockClear()
    const boton = await llamar(id)
    expect(boton).toEqual({ status: 200, datos: { ok: true, projectId: expect.any(Number) } })
    const [proyecto] = await db.select().from(projects).where(eq(projects.id, boton.datos.projectId))
    expect(proyecto!.slug).toBe(`pagina-de-panaderia-sur-p${id}`)
    expect(proyecto!.internalNotes).toMatch(/confirmado a mano/)
    expect((await propuesta(id))!).toMatchObject({ estado: 'convertida', projectId: proyecto!.id, clientId: proyecto!.clientId })
    expect(sendInvitationEmail).toHaveBeenCalledTimes(1)
    // Él mismo oprimió el botón: no se le avisa al celular de algo que está viendo.
    expect(sendPush).not.toHaveBeenCalled()
    const rastro = await db.select().from(securityEvents).where(eq(securityEvents.ruleId, 'plano.convertida'))
    expect(rastro).toHaveLength(1)

    // Un segundo clic no crea otro.
    expect((await llamar(id)).status).toBe(409)
    expect((await cuantas()).proyectos).toBe(antes.proyectos + 1)
  })

  it('los borradores llevan la ciudad de expedición y el pago queda a nombre del cliente', async () => {
    await db.insert(appSettings).values({ key: 'emisor_ciudad', value: 'Bogotá', updatedAt: new Date() }).onConflictDoNothing()
    const id = await aceptada('Portal de Norte', 'norte@example.com')
    const reference = await pagarAnticipo(id)
    const r = await convertirPorReferencia(reference)
    expect(r.convertida).toBe(true)
    const cuentas = await db.select().from(invoices).where(eq(invoices.projectId, r.projectId!))
    expect(cuentas.length).toBeGreaterThan(0)
    // Sin ciudad no se pueden emitir, y nadie lo notaba hasta ese momento.
    expect(cuentas.every((c) => c.city === 'Bogotá' && c.contractRef === `Propuesta ${id}-v1`)).toBe(true)
    // Numeradas seguidas aunque se creen de un solo golpe.
    const numeros = cuentas.map((c) => Number(c.number.slice(-3)))
    expect(numeros).toEqual(numeros.map((_, i) => numeros[0]! + i))
    const [pago] = await db.select().from(payments).where(eq(payments.reference, reference))
    expect(pago!.clientId).toBe(cuentas[0]!.clientId)
    expect(vi.mocked(sendPush).mock.calls.map((c) => c[0])).toEqual(['Anticipo pagado: proyecto creado'])
  })

  it('anticipo por transferencia: se crea a mano y ya no se puede cobrar en línea', async () => {
    const id = await aceptada('Sitio de Oriente', 'oriente@example.com')
    // El cliente abrió el checkout pero pagó por transferencia.
    const abierto = await anticipo((await propuesta(id))!)
    if ('error' in abierto) throw new Error(abierto.error)
    expect((await convertir((await propuesta(id))!, { manual: true })).convertida).toBe(true)
    expect(await anticipo((await propuesta(id))!)).toEqual({ status: 409, error: 'El anticipo ya está pagado.' })

    // Si de todos modos paga en la pestaña que dejó abierta, Mike se entera.
    vi.mocked(sendPush).mockClear()
    for (const status of ['pending', 'approved'] as const) {
      await applyGatewayEvent({ provider: 'mock', type: 'transaction.updated', reference: abierto.payment.reference, gatewayTxId: `tx-${id}`, status })
    }
    expect((await convertirPorReferencia(abierto.payment.reference)).convertida).toBe(false)
    expect(vi.mocked(sendPush).mock.calls.map((c) => c[0])).toEqual([expect.stringMatching(/pago doble/)])
  })

  it('en dólares crea el proyecto sin cuentas de cobro', async () => {
    const id = await aceptada('Portal for Acme', 'acme@example.com', { moneda: 'USD' })
    const antes = await cuantas()
    const r = await convertir((await propuesta(id))!, { manual: true })
    expect(r.convertida).toBe(true)
    const despues = await cuantas()
    expect([despues.proyectos - antes.proyectos, despues.cuentas - antes.cuentas]).toEqual([1, 0])
  })

  it('el botón solo sirve para una propuesta aceptada', async () => {
    const p = await crearPropuesta(config('Borrador', 'borrador@example.com'))
    expect((await llamar(p.id)).status).toBe(409)
    expect((await llamar(99_999)).status).toBe(404)
  })
})
