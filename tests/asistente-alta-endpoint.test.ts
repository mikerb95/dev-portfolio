// El alta de un cliente de punta a punta por los endpoints del panel, con el
// modelo simulado: lo que se prueba es el cableado. Un dato mal escrito no
// gasta la propuesta, y lo que Mike escribe en la tarjeta no llega al modelo,
// ni a la conversación guardada, ni al rastro de auditoría.

import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('../src/db', async () => {
  const { createClient } = await import('@libsql/client')
  const { drizzle } = await import('drizzle-orm/libsql')
  const { tmpdir } = await import('node:os')
  const { join } = await import('node:path')
  const schema = await import('../src/db/schema')
  const client = createClient({ url: `file:${join(tmpdir(), `asistente-alta-api-${process.pid}-${Date.now()}.db`)}` })
  return { db: drizzle(client, { schema }) }
})
vi.mock('../src/lib/email', () => ({ SITE_URL: 'https://codebymike.net', sendInvitationEmail: vi.fn(async () => ({ ok: true })), sendResetEmail: vi.fn() }))

// Todo lo que el servidor le manda a la API, y lo que ella responde por turnos.
const modelo = vi.hoisted(() => ({ recibido: [] as string[], guion: [] as { stop_reason: string; content: unknown[] }[] }))
vi.mock('@anthropic-ai/sdk', () => ({
  default: class {
    beta = {
      messages: {
        stream: (params: unknown) => {
          modelo.recibido.push(JSON.stringify(params))
          const r = modelo.guion.shift()
          return { finalMessage: async () => ({ ...r!, usage: { input_tokens: 100, output_tokens: 10 } }) }
        },
      },
    }
  },
}))

import { asistenteConversaciones, clients, clientUsers, invoices, projects, securityEvents } from '../src/db/schema'
import { db } from '../src/db'
import { sendInvitationEmail } from '../src/lib/email'
import { POST as preguntar } from '../src/pages/api/admin/asistente/index'
import { POST as decidir } from '../src/pages/api/admin/asistente/decision'

const DATOS = { correo: 'laura@norte.co', celular: '3104641228', documento: '900123456-7', direccion: 'Calle Falsa 123', ciudad: 'Tunja', invitar: true }
const SECRETOS = ['laura@norte.co', '3104641228', '900123456', 'Calle Falsa', 'Tunja', '/portal/invitacion/']

const ALTA = {
  cliente: { empresa: 'Norte SAS', contacto: 'Laura Gómez' },
  proyecto: { titulo: 'Página web de Norte SAS' },
  valorTotal: 3_000_000,
  pagos: [{ cuando: 'inicio', porcentaje: 50 }, { cuando: 'Publicación' }],
  invitarAlPortal: true,
}
const propone = (input: unknown) => ({ stop_reason: 'tool_use', content: [{ type: 'tool_use', id: 't1', name: 'alta_cliente', input }] })
const dice = (text: string) => ({ stop_reason: 'end_turn', content: [{ type: 'text', text }] })

type Evento = { tipo: string; [k: string]: any }
async function llamar(ruta: unknown, body: unknown): Promise<{ status: number; json: any; eventos: Evento[] }> {
  const url = new URL('https://codebymike.net/api/admin/asistente')
  const request = new Request(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
  const res = await (ruta as (ctx: unknown) => Promise<Response>)({ request, url, locals: {} })
  const texto = await res.text()
  if (!res.headers.get('Content-Type')?.includes('event-stream')) return { status: res.status, json: JSON.parse(texto), eventos: [] }
  return { status: res.status, json: null, eventos: texto.split('\n\n').filter(Boolean).map((l) => JSON.parse(l.replace(/^data: /, ''))) }
}

/** Deja una propuesta de alta esperando el clic, y devuelve el id de la conversación. */
async function proponer(alta: unknown = ALTA, pregunta = 'Cliente nuevo: Norte SAS, página web por 3 millones, mitad de anticipo') {
  modelo.guion.push(propone(alta))
  const { eventos } = await llamar(preguntar, { pregunta })
  const id = eventos.find((e) => e.tipo === 'conversacion')!.id as string
  return { id, tarjeta: eventos.find((e) => e.tipo === 'aprobacion') }
}
const estado = async () => (await db.select().from(asistenteConversaciones))[0]!.estado

beforeAll(async () => {
  const { migrate } = await import('drizzle-orm/libsql/migrator')
  await migrate(db as never, { migrationsFolder: 'drizzle' })
})
beforeEach(async () => {
  vi.stubEnv('ANTHROPIC_API_KEY', 'sk-ant-de-mentira')
  vi.mocked(sendInvitationEmail).mockClear()
  modelo.recibido.length = 0
  modelo.guion.length = 0
  for (const t of [asistenteConversaciones, securityEvents, invoices, projects, clientUsers, clients]) await db.delete(t)
})
afterEach(() => vi.unstubAllEnvs())

describe('alta de cliente por el panel', () => {
  it('crea todo al aprobar, y los datos personales no salen del camino corto', async () => {
    const { id, tarjeta } = await proponer()
    expect(tarjeta).toMatchObject({ herramienta: 'alta_cliente', vista: { tipo: 'alta', cliente: { nombre: 'Norte SAS' } } })
    expect(await db.select().from(clients)).toEqual([])

    modelo.guion.push(dice('Listo: Norte SAS quedó creado.'))
    const { status, eventos } = await llamar(decidir, { id, aprobado: true, datos: DATOS })
    expect(status).toBe(200)
    expect(eventos.find((e) => e.tipo === 'dato')).toMatchObject({ datos: { hecho: true, invitacion: 'enviada' } })

    const [cliente] = await db.select().from(clients)
    expect(cliente).toMatchObject({ name: 'Laura Gómez', company: 'Norte SAS', email: 'laura@norte.co', phone: '+573104641228', portalEnabled: true })
    expect(await db.select().from(invoices)).toHaveLength(2)
    expect(sendInvitationEmail).toHaveBeenCalledTimes(1)

    // Ni al modelo, ni a la conversación guardada, ni a la pantalla por el
    // evento del resultado, ni al micro-SIEM.
    expect(modelo.recibido).toHaveLength(2)
    const rastros = {
      modelo: modelo.recibido.join('\n'),
      conversacion: JSON.stringify(await db.select().from(asistenteConversaciones)),
      eventos: JSON.stringify(eventos),
      auditoria: JSON.stringify(await db.select().from(securityEvents)),
    }
    for (const [donde, texto] of Object.entries(rastros)) for (const s of SECRETOS) expect(texto, `${s} en ${donde}`).not.toContain(s)
    expect((await db.select().from(securityEvents)).map((e) => e.ruleId)).toEqual(['asistente.pregunta', 'asistente.propuesta_aprobada'])
  })

  it('un dato mal escrito no gasta la propuesta: se corrige en la misma tarjeta', async () => {
    const { id } = await proponer()
    const mal = await llamar(decidir, { id, aprobado: true, datos: { ...DATOS, correo: 'laura@', celular: '12' } })
    expect(mal.status).toBe(422)
    expect(Object.keys(mal.json.campos).sort()).toEqual(['celular', 'correo'])
    expect(await estado()).toBe('esperando_aprobacion')
    expect(await db.select().from(clients)).toEqual([])
    // Tampoco se le cuenta a la IA ni queda como aprobada en la auditoría.
    expect(modelo.recibido).toHaveLength(1)
    expect((await db.select().from(securityEvents)).map((e) => e.ruleId)).toEqual(['asistente.pregunta'])

    modelo.guion.push(dice('Creado.'))
    expect((await llamar(decidir, { id, aprobado: true, datos: { ...DATOS, invitar: false } })).status).toBe(200)
    expect(await db.select().from(clients)).toHaveLength(1)
    expect(await estado()).toBe('terminada')
  })

  it('dos clics crean una sola vez', async () => {
    const { id } = await proponer()
    modelo.guion.push(dice('Creado.'), dice('Creado.'))
    const datos = { ...DATOS, invitar: false }
    const respuestas = await Promise.all([llamar(decidir, { id, aprobado: true, datos }), llamar(decidir, { id, aprobado: true, datos })])
    expect(respuestas.map((r) => r.status).sort()).toEqual([200, 409])
    expect(await db.select().from(clients)).toHaveLength(1)
    expect((await llamar(decidir, { id, aprobado: true, datos })).status).toBe(409)
  })

  it('descartar no revisa los datos ni crea nada', async () => {
    const { id } = await proponer()
    modelo.guion.push(dice('Queda descartado.'))
    const r = await llamar(decidir, { id, aprobado: false, datos: { correo: 'a medias' } })
    expect(r.status).toBe(200)
    expect(await db.select().from(clients)).toEqual([])
    expect(modelo.recibido.at(-1)).not.toContain('a medias')
  })

  it('la invitación depende de la casilla, no de lo que haya pedido el modelo', async () => {
    const { id } = await proponer({ ...ALTA, invitarAlPortal: true })
    modelo.guion.push(dice('Creado.'))
    await llamar(decidir, { id, aprobado: true, datos: { ...DATOS, invitar: undefined } })
    expect(await db.select().from(clients)).toHaveLength(1)
    expect(sendInvitationEmail).not.toHaveBeenCalled()
  })

  it('las demás escrituras siguen igual: sin datos que revisar', async () => {
    const [c] = await db.insert(clients).values({ name: 'Sur', createdAt: new Date() }).returning()
    modelo.guion.push({
      stop_reason: 'tool_use',
      content: [{ type: 'tool_use', id: 't1', name: 'crear_cuenta_cobro', input: { clienteId: c!.id, conceptos: [{ descripcion: 'Hosting', cantidad: 1, valorUnitario: 100_000 }], concepto: 'Hosting' } }],
    })
    const { eventos } = await llamar(preguntar, { pregunta: 'cuenta a Sur por el hosting' })
    const id = eventos.find((e) => e.tipo === 'conversacion')!.id
    modelo.guion.push(dice('Creada.'))
    expect((await llamar(decidir, { id, aprobado: true })).status).toBe(200)
    expect(await db.select().from(invoices)).toHaveLength(1)
  })
})
