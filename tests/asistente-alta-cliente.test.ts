import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

// BD libsql en archivo temporal (no :memory:, ver CLAUDE.md) con el schema real.
vi.mock('../src/db', async () => {
  const { createClient } = await import('@libsql/client')
  const { drizzle } = await import('drizzle-orm/libsql')
  const { tmpdir } = await import('node:os')
  const { join } = await import('node:path')
  const schema = await import('../src/db/schema')
  const client = createClient({ url: `file:${join(tmpdir(), `asistente-alta-${process.pid}-${Date.now()}.db`)}` })
  return { db: drizzle(client, { schema }) }
})
vi.mock('../src/lib/email', () => ({ SITE_URL: 'https://codebymike.net', sendInvitationEmail: vi.fn(), sendResetEmail: vi.fn() }))

import { asc, eq, sql } from 'drizzle-orm'
import { z } from 'zod'
import { db } from '../src/db'
import {
  appSettings,
  clientInvitations,
  clients,
  clientUsers,
  finances,
  invoiceItems,
  invoices,
  payments,
  portalAuditLog,
  projectMilestones,
  projects,
} from '../src/db/schema'
import { ESCRITURAS, escritura } from '../src/lib/asistente/escrituras'
import { crearAltaAprobada, prepararAlta, validarDatosAlta } from '../src/lib/asistente/escrituras/alta-cliente'
import { HERRAMIENTAS } from '../src/lib/asistente/herramientas'
import { emitirCuentaCobro } from '../src/lib/cuentas-cobro-db'
import { sendInvitationEmail } from '../src/lib/email'

const DATOS = { correo: 'Laura@Norte.co', celular: '310 464 1228', documento: '900.123.456-7', direccion: 'Calle 1 # 2-3', ciudad: 'Bogotá', invitar: false }

/** "Cliente nuevo: Norte SAS, una página web por 3 millones, mitad de anticipo." */
const entrada = (extra: Record<string, unknown> = {}) => ({
  cliente: { empresa: 'Norte SAS', contacto: 'Laura Gómez' },
  proyecto: { titulo: 'Página web de Norte SAS', descripcion: 'Sitio con catálogo y formulario de contacto.', inicio: '2027-01-11', fin: '2027-02-26' },
  valorTotal: 3_000_000,
  pagos: [{ cuando: 'inicio', porcentaje: 50 }, { cuando: 'Publicación' }],
  ...extra,
})

const preparar = async (e: unknown) => {
  const p = await prepararAlta(e)
  if (!p.ok) throw new Error(p.error)
  return p
}
const errorDe = async (e: unknown) => {
  const p = await prepararAlta(e)
  return p.ok ? null : p.error
}
const crear = async (e: unknown, datos = DATOS as Record<string, string | boolean>) => {
  const r = await crearAltaAprobada(e, datos)
  if (!r.ok) throw new Error(r.error)
  return r.datos
}

const TABLAS = { clients, clientUsers, clientInvitations, projects, projectMilestones, invoices, invoiceItems, payments, finances }
const conteo = async () => Object.fromEntries(await Promise.all(Object.entries(TABLAS).map(async ([k, t]) => [k, (await db.select().from(t)).length])))

const clienteViejo = async (v: Partial<typeof clients.$inferInsert> = {}) => {
  const [c] = await db.insert(clients).values({ name: 'Laura Ruiz', company: 'Sur SAS', createdAt: new Date(), ...v }).returning()
  return c!
}

beforeAll(async () => {
  const { migrate } = await import('drizzle-orm/libsql/migrator')
  await migrate(db as never, { migrationsFolder: 'drizzle' })
})

beforeEach(async () => {
  vi.mocked(sendInvitationEmail).mockReset().mockResolvedValue({ ok: true } as never)
  vi.spyOn(console, 'error').mockImplementation(() => {})
  for (const t of [portalAuditLog, invoiceItems, invoices, projectMilestones, projects, clientInvitations, clientUsers, clients, appSettings]) await db.delete(t)
  await db.insert(appSettings).values(
    Object.entries({
      emisor_nombre: 'Mike',
      emisor_cedula: '1.000.000',
      emisor_direccion: 'Cra 7',
      emisor_ciudad: 'Bogotá',
      emisor_banco: 'Banco',
      emisor_numero_cuenta: '123',
    }).map(([key, value]) => ({ key, value, updatedAt: new Date() }))
  )
})
afterEach(async () => {
  await db.run(sql`DROP TRIGGER IF EXISTS falla_simulada`)
  vi.restoreAllMocks()
})

describe('catálogo', () => {
  it('es una escritura con aprobación y el modelo no tiene dónde poner datos personales', () => {
    expect(HERRAMIENTAS.map((h) => h.nombre)).not.toContain('alta_cliente')
    expect(ESCRITURAS.map((e) => e.nombre)).toContain('alta_cliente')
    // El bucle asume la primera cuando una propuesta vieja no dice cuál era.
    expect(ESCRITURAS[0]!.nombre).toBe('crear_cuenta_cobro')

    const claves: string[] = []
    const recorrer = (nodo: unknown): void => {
      if (!nodo || typeof nodo !== 'object') return
      const { properties, items } = nodo as { properties?: Record<string, unknown>; items?: unknown }
      for (const [k, v] of Object.entries(properties ?? {})) {
        claves.push(k)
        recorrer(v)
      }
      recorrer(items)
    }
    recorrer(z.toJSONSchema(escritura('alta_cliente')!.esquema))
    expect(claves).toContain('titulo')
    expect(claves.filter((k) => /corre|mail|celu|tel|nit|docu|cedula|direcc|ciudad|borr|elim|delete/i.test(k))).toEqual([])
  })
})

describe('la tarjeta', () => {
  it('trae todo lo que se va a crear y no escribe nada', async () => {
    const antes = await conteo()
    const { vista } = await preparar(entrada())
    expect(vista).toMatchObject({
      rotulo: 'Cliente nuevo',
      cliente: { nombre: 'Norte SAS', contacto: 'Laura Gómez' },
      proyecto: { titulo: 'Página web de Norte SAS' },
      hitos: [{ titulo: 'Publicación', fecha: null }],
      parecidos: [],
      avisos: [],
      reglaPagos: null,
      faltantesParaEmitir: [],
    })
    expect(vista.total).toMatch(/3\.000\.000 COP/)
    expect(vista.pagos.map((p) => [p.concepto, p.estado])).toEqual([['Anticipo al firmar', 'borrador'], ['Al cumplir: publicación', 'borrador']])
    expect(vista.proyecto.fechas).toMatch(/empieza.*termina/)
    expect(vista.campos.map((c) => c.id)).toEqual(['correo', 'celular', 'documento', 'direccion', 'ciudad', 'invitar'])
    expect(vista.campos.find((c) => c.id === 'documento')).toMatchObject({ etiqueta: 'NIT' })
    expect(vista.campos.find((c) => c.id === 'invitar')).toMatchObject({ marcada: false })
    expect(await conteo()).toEqual(antes)
  })

  it('la casilla de la invitación solo sale marcada si Mike la pidió', async () => {
    const { vista } = await preparar(entrada({ invitarAlPortal: true }))
    expect(vista.campos.find((c) => c.id === 'invitar')?.marcada).toBe(true)
  })

  it('si no dice cómo le pagan, usa la regla de Plano y lo dice', async () => {
    const { vista } = await preparar(entrada({ pagos: undefined }))
    expect(vista.pagos.map((p) => p.pct)).toEqual([40, 30, 30])
    expect(vista.reglaPagos).toMatch(/regla de Plano/)
  })

  it('avisa si ya hay un cliente parecido, con el enlace a su ficha', async () => {
    const c = await clienteViejo({ name: 'Pedro', company: 'NORTE S.A.S.' })
    const { vista } = await preparar(entrada())
    expect(vista.parecidos).toEqual([{ nombre: 'NORTE S.A.S. (Pedro)', enlace: `/admin/clients#cliente-${c.id}` }])
  })

  it('dice qué falta de mi lado para emitir, y en dólares que no hay cuentas', async () => {
    await db.delete(appSettings).where(eq(appSettings.key, 'emisor_banco'))
    expect((await preparar(entrada())).vista.faltantesParaEmitir).toEqual(['falta el banco del emisor'])
    const usd = (await preparar(entrada({ moneda: 'USD', valorTotal: 1_200 }))).vista
    expect(usd.pagos.every((p) => p.estado === 'sin cuenta')).toBe(true)
    expect(usd.avisos.join(' ')).toMatch(/dólares/)
    expect(usd.faltantesParaEmitir).toEqual([])
    expect(usd.campos.find((c) => c.id === 'documento')?.ayuda).toBeUndefined()
  })

  it('para un cliente que ya existe no pide datos y avisa si el proyecto se repite', async () => {
    const c = await clienteViejo()
    await db.insert(projects).values({ slug: 'tienda', title: 'Tienda en línea', status: 'activo', clientId: c.id, createdAt: new Date() })
    const { vista } = await preparar(entrada({ cliente: undefined, clienteId: c.id, proyecto: { titulo: 'tienda en linea' }, invitarAlPortal: true }))
    expect(vista).toMatchObject({ rotulo: 'Proyecto nuevo', cliente: { nombre: 'Sur SAS' }, campos: [] })
    expect(vista.avisos.join(' ')).toMatch(/ya tiene un proyecto.*Portal de clientes/)
    expect(vista.faltantesParaEmitir).toEqual([expect.stringMatching(/NIT o cédula del deudor/)])
  })

  it('devuelve al modelo lo que no cuadra, para que pregunte', async () => {
    expect(await errorDe(entrada({ cliente: undefined }))).toMatch(/quién es el cliente/)
    expect(await errorDe(entrada({ cliente: {} }))).toMatch(/quién es el cliente/)
    expect(await errorDe(entrada({ clienteId: 1 }))).toMatch(/no los dos/)
    expect(await errorDe(entrada({ cliente: undefined, clienteId: 999 }))).toMatch(/999/)
    expect(await errorDe(entrada({ pagos: [{ cuando: 'inicio', porcentaje: 50 }, { cuando: 'Entrega', porcentaje: 30 }] }))).toMatch(/80 %/)
    expect(await errorDe(entrada({ proyecto: { titulo: 'Web', inicio: '2027-03-01', fin: '2027-02-01' } }))).toMatch(/antes de la de inicio/)
    expect(await errorDe(entrada({ proyecto: { titulo: 'Web', fin: '2027-02-30' } }))).toMatch(/no es una fecha válida/)
  })

  it('el dinero no entra en nada de lo que ve el cliente en su portal', async () => {
    for (const proyecto of [{ titulo: 'Web por $3.000.000' }, { titulo: 'Web', descripcion: 'Mitad de anticipo: 1.500.000 COP' }]) {
      expect(await errorDe(entrada({ proyecto }))).toMatch(/lo[s]? ve el cliente/)
    }
    expect(await errorDe(entrada({ hitos: [{ titulo: 'Publicación', descripcion: 'Paga $1.500.000' }] }))).toMatch(/lo[s]? ve el cliente/)
  })
})

describe('los datos que Mike escribe en la tarjeta', () => {
  const revisar = (datos: Record<string, string | boolean>) => validarDatosAlta(entrada(), datos)

  it('todos son opcionales, y los errores salen por campo', async () => {
    expect(await revisar({})).toBeNull()
    expect(await revisar(DATOS)).toBeNull()
    const errores = await revisar({ correo: 'laura@', celular: '123', documento: 'no sé', direccion: 'x'.repeat(300), ciudad: '' })
    expect(Object.keys(errores!).sort()).toEqual(['celular', 'correo', 'direccion', 'documento'])
  })

  it('no deja repetir el correo ni el celular de otra ficha, aunque estén escritos distinto', async () => {
    await clienteViejo({ name: 'Pedro', email: 'pedro@sur.co', phone: '+573104641228' })
    expect(await revisar({ correo: 'PEDRO@sur.co', celular: '310 464 1228' })).toEqual({ correo: 'Ya es el correo de Pedro', celular: 'Ya es el celular de Pedro' })
  })

  it('para invitar hace falta un correo, y que no entre ya al portal por otro cliente', async () => {
    expect(await revisar({ invitar: true })).toEqual({ correo: expect.stringMatching(/hace falta su correo/) })
    const c = await clienteViejo()
    await db.insert(clientUsers).values({ clientId: c.id, email: 'socia@sur.co', role: 'owner', status: 'active', createdAt: new Date() })
    expect(await revisar({ invitar: true, correo: 'Socia@sur.co' })).toEqual({ correo: expect.stringMatching(/ya entra al portal/) })
    // Sin invitar no estorba: el usuario del portal y la ficha son cosas distintas.
    expect(await revisar({ invitar: false, correo: 'Socia@sur.co' })).toBeNull()
  })

  it('con un cliente que ya existe no hay nada que revisar', async () => {
    const c = await clienteViejo()
    expect(await validarDatosAlta(entrada({ cliente: undefined, clienteId: c.id }), { correo: 'basura' })).toBeNull()
  })
})

describe('crear', () => {
  it('deja la ficha, el proyecto, los hitos y las cuentas, listos para emitir', async () => {
    const r = await crear(entrada())
    const [cliente] = await db.select().from(clients)
    expect(cliente).toMatchObject({ name: 'Laura Gómez', company: 'Norte SAS', email: 'Laura@Norte.co', phone: '+573104641228', portalEnabled: false })
    expect(JSON.parse(cliente!.billingInfo!)).toEqual({ NIT: '900.123.456-7', Dirección: 'Calle 1 # 2-3', Ciudad: 'Bogotá' })

    const [proyecto] = await db.select().from(projects)
    expect(proyecto).toMatchObject({ slug: 'pagina-web-de-norte-sas', status: 'activo', visible: false, clientId: cliente!.id })
    // El dinero solo en la nota interna: la descripción sale en el portal.
    expect(proyecto!.description).toBe('Sitio con catálogo y formulario de contacto.')
    expect(proyecto!.internalNotes).toMatch(/3\.000\.000 COP/)

    const hitos = await db.select().from(projectMilestones)
    expect(hitos).toEqual([expect.objectContaining({ projectId: proyecto!.id, title: 'Publicación', visibleToClient: true, sortOrder: 0, dueAt: null })])

    const cuentas = await db.select().from(invoices).orderBy(asc(invoices.id))
    expect(cuentas.map((c) => [c.docType, c.status, c.totalCents, c.city, c.projectId])).toEqual([
      ['cuenta_cobro', 'draft', 150_000_000, 'Bogotá', proyecto!.id],
      ['cuenta_cobro', 'draft', 150_000_000, 'Bogotá', proyecto!.id],
    ])
    expect(new Set(cuentas.map((c) => c.number)).size).toBe(2)
    expect((await db.select().from(invoiceItems)).map((i) => i.description)).toEqual([
      'Anticipo al firmar · Página web de Norte SAS',
      'Al cumplir: publicación · Página web de Norte SAS',
    ])
    // La prueba de que quedó completa: se puede emitir sin tocar nada más.
    expect((await emitirCuentaCobro(cuentas[0]!.id)).ok).toBe(true)

    expect(r).toMatchObject({
      hecho: true,
      resumen: 'Norte SAS creado con su proyecto y 2 cuentas en borrador',
      enlace: `/admin/projects/${proyecto!.id}`,
      invitacion: null,
      faltantesParaEmitir: [],
    })
    expect(r.cuentas.map((c) => c.enlace)).toEqual(cuentas.map((c) => `/admin/cuentas-cobro/${c.id}`))
    // Lo que no hace: cobrar, registrar ingresos ni mandar nada.
    expect(await conteo()).toMatchObject({ payments: 0, finances: 0, clientUsers: 0 })
    expect(sendInvitationEmail).not.toHaveBeenCalled()
  })

  it('sin datos de facturación crea igual y dice qué falta para emitir', async () => {
    const r = await crear(entrada(), {})
    expect(r.faltantesParaEmitir).toEqual([expect.stringMatching(/NIT o cédula del deudor/)])
    expect((await db.select().from(clients))[0]).toMatchObject({ email: null, phone: null, billingInfo: null })
  })

  it('empresa sin contacto y persona sin empresa se guardan como en el resto del panel', async () => {
    await crear(entrada({ cliente: { empresa: 'Oriente SAS' } }), {})
    await crear(entrada({ cliente: { contacto: 'Ana Díaz' }, proyecto: { titulo: 'Portafolio' } }), { documento: '1020304050' })
    const filas = await db.select().from(clients).orderBy(asc(clients.id))
    expect(filas.map((c) => [c.name, c.company])).toEqual([['Oriente SAS', 'Oriente SAS'], ['Ana Díaz', null]])
    expect(JSON.parse(filas[1]!.billingInfo!)).toEqual({ Cédula: '1020304050' })
  })

  it('un proyecto con el mismo título no choca con el que ya estaba', async () => {
    await crear(entrada({ cliente: { empresa: 'Uno SAS' }, proyecto: { titulo: 'Web' } }), {})
    await crear(entrada({ cliente: { empresa: 'Uno SAS' }, proyecto: { titulo: 'Web' } }), {})
    expect((await db.select().from(projects)).map((p) => p.slug).sort()).toEqual(['web-uno', 'web-uno-2'])
  })

  it('para un cliente que ya existe solo suma: su ficha no cambia', async () => {
    const antes = await clienteViejo({ email: 'sur@sur.co', portalEnabled: false })
    // Aunque llegaran datos o la casilla, no hay ficha que llenar ni a quién invitar.
    const r = await crear(entrada({ cliente: undefined, clienteId: antes.id, invitarAlPortal: true }), { ...DATOS, invitar: true })
    expect(await db.select().from(clients)).toEqual([antes])
    expect(r.resumen).toBe('Proyecto "Página web de Norte SAS" creado para Sur SAS, con 2 cuentas en borrador')
    expect(r.invitacion).toBeNull()
    expect(sendInvitationEmail).not.toHaveBeenCalled()
  })

  it('lo ya pagado y lo que es en dólares no genera cuenta, pero queda anotado', async () => {
    await crear(entrada({ pagos: [{ cuando: 'inicio', porcentaje: 50, yaPagado: true }, { cuando: 'Publicación' }] }), {})
    expect((await db.select().from(invoices)).map((c) => c.totalCents)).toEqual([150_000_000])
    expect((await db.select().from(projects))[0]!.internalNotes).toMatch(/Anticipo al firmar.*ya pagado/)

    const r = await crear(entrada({ cliente: { empresa: 'Acme Inc' }, moneda: 'USD', valorTotal: 1_200 }), {})
    expect(r.cuentas).toEqual([])
    expect(await db.select().from(invoices)).toHaveLength(1)
  })

  it('las cuotas por fecha vencen cuando dijo Mike y no aparecen como hitos', async () => {
    const pagos = ['2027-01-30', '2027-02-27', '2027-03-30'].map((vence) => ({ cuando: 'fecha', vence }))
    await crear(entrada({ pagos }), {})
    expect(await db.select().from(projectMilestones)).toEqual([])
    const vencen = (await db.select().from(invoices).orderBy(asc(invoices.number))).map((c) => c.dueAt!.toISOString().slice(0, 10))
    expect(vencen).toEqual(['2027-01-30', '2027-02-27', '2027-03-30'])
  })
})

describe('si algo falla', () => {
  it('no queda nada a medias y el error no lleva los datos del cliente', async () => {
    const antes = await conteo()
    // En el último paso, con el cliente y el proyecto ya escritos.
    await db.run(sql`CREATE TRIGGER falla_simulada BEFORE INSERT ON invoice_items BEGIN SELECT RAISE(ABORT, 'falla simulada'); END`)
    const r = await escritura('alta_cliente')!.ejecutar(entrada(), { ...DATOS, invitar: true })
    expect(r).toEqual({ ok: false, error: expect.stringMatching(/no quedó nada a medias.*falla simulada/) })
    expect(await conteo()).toEqual(antes)
    expect(sendInvitationEmail).not.toHaveBeenCalled()
    const contado = JSON.stringify([r, vi.mocked(console.error).mock.calls])
    for (const dato of ['Laura@Norte.co', '3104641228', '900.123.456', 'Calle 1', 'Failed query']) expect(contado).not.toContain(dato)

    // Con la base sana, la misma aprobación sale limpia.
    await db.run(sql`DROP TRIGGER falla_simulada`)
    await crear(entrada())
    expect((await db.select().from(projects)).map((p) => p.slug)).toEqual(['pagina-web-de-norte-sas'])
  })

  it('si otra pestaña tomó el correo entre la tarjeta y el clic, no crea nada ni cuenta de quién es', async () => {
    await clienteViejo({ name: 'Pedro Secreto', email: 'laura@norte.co' })
    const r = await crearAltaAprobada(entrada(), DATOS)
    expect(r).toEqual({ ok: false, error: expect.stringMatching(/No se creó nada.*correo/) })
    expect(JSON.stringify(r)).not.toMatch(/Pedro|laura@/i)
    expect(await db.select().from(projects)).toEqual([])
  })
})

describe('invitación al portal', () => {
  it('sale solo con la casilla marcada, y nunca porque lo pida el modelo', async () => {
    await crear(entrada({ invitarAlPortal: true }), { ...DATOS, invitar: false })
    expect(sendInvitationEmail).not.toHaveBeenCalled()

    const r = await crear(entrada({ cliente: { empresa: 'Oriente SAS', contacto: 'Ana' } }), { correo: 'ana@oriente.co', invitar: true })
    expect(r.invitacion).toBe('enviada')
    expect(sendInvitationEmail).toHaveBeenCalledTimes(1)
    expect(vi.mocked(sendInvitationEmail).mock.calls[0]![0]).toMatchObject({ to: 'ana@oriente.co', clientName: 'Oriente SAS' })
    const [usuario] = await db.select().from(clientUsers)
    expect(usuario).toMatchObject({ email: 'ana@oriente.co', name: 'Ana', role: 'owner', status: 'invited', clientId: r.clienteId })
    const [ficha] = await db.select().from(clients).where(eq(clients.id, r.clienteId))
    expect(ficha!.portalEnabled).toBe(true)
    await vi.waitFor(async () => expect((await db.select().from(portalAuditLog)).map((a) => a.action)).toEqual(['invite.sent']))
    // El enlace deja fijar la contraseña del cliente: no puede quedar en el chat.
    const { url } = vi.mocked(sendInvitationEmail).mock.calls[0]![0]
    expect(url).toContain('/portal/invitacion/')
    expect(JSON.stringify(r)).not.toMatch(/invitacion\/|ana@/)
  })

  it('si el correo no sale, el alta queda y lo dice', async () => {
    vi.mocked(sendInvitationEmail).mockResolvedValue({ ok: false, error: 'Resend 500 para laura@norte.co' } as never)
    const r = await crear(entrada(), { ...DATOS, invitar: true })
    expect(r.invitacion).toBe('sin_enviar')
    expect(r.siguientePaso).toMatch(/NO salió/)
    expect(JSON.stringify(r)).not.toMatch(/Resend|laura@/i)
    expect(await db.select().from(projects)).toHaveLength(1)

    vi.mocked(sendInvitationEmail).mockRejectedValue(new Error('sin red'))
    const otra = await crear(entrada({ cliente: { empresa: 'Otra SAS' } }), { correo: 'otra@otra.co', invitar: true })
    expect(otra.invitacion).toBe('sin_enviar')
  })
})
