import { encode } from '@auth/core/jwt'
import { createClient } from '@libsql/client'
import type { BrowserContext } from '@playwright/test'
import { randomUUID } from 'node:crypto'
import { E2E } from '../playwright.config'
import { expect, recogerErrores, test } from './fixtures'

// Asistente del dashboard de punta a punta (RF-210): caja, búsqueda sin IA,
// rutas, base y bucle reales; solo la API de Claude es falsa
// (e2e/fake-anthropic.mjs). Dentro de /admin los clics van con force: true
// (el panel no produce frames en headless, ver e2e/infra.spec.ts).
// Esperas de 60 s en el primer paso de cada flujo: la primera petición a
// /api/admin/asistente compila la ruta y el SDK en el servidor de desarrollo, y
// en frío eso solo ya pasa de 20 s.

const COOKIE = 'authjs.session-token'
const CLIENTE = 'Cliente E2E Asistente'
/** La empresa que propone el alta de prueba (guionAsistente, en fake-anthropic.mjs). */
const ALTA = 'Alta E2E SAS'
const db = createClient({ url: E2E.mainDbUrl })

async function sesionAdmin(context: BrowserContext) {
  const login = 'nadie-e2e'
  const token = await encode({
    token: { name: login, sub: 'e2e-asistente', login, sid: `e2e-asistente-${randomUUID()}`, authTime: Date.now() },
    secret: E2E.authSecret,
    salt: COOKIE,
  })
  await context.addCookies([{ name: COOKIE, value: token, url: E2E.baseURL, httpOnly: true }])
}

test.describe.configure({ mode: 'serial' })

test.beforeAll(async () => {
  // Solo en archivo: sqld (E2E_DB_MODE=server) no acepta este PRAGMA ni lo necesita.
  if (E2E.mainDbUrl.startsWith('file:')) await db.execute('PRAGMA busy_timeout = 5000')
})

test.beforeEach(async ({ context }) => {
  await db.execute('DELETE FROM asistente_conversaciones')
  await db.execute(`DELETE FROM app_settings WHERE key = 'asistente_gasto'`)
  await db.execute({ sql: `DELETE FROM invoice_items WHERE invoice_id IN (SELECT i.id FROM invoices i JOIN clients c ON c.id = i.client_id WHERE c.name = ?)`, args: [CLIENTE] })
  await db.execute({ sql: `DELETE FROM invoices WHERE client_id IN (SELECT id FROM clients WHERE name = ?)`, args: [CLIENTE] })
  await db.execute({ sql: 'DELETE FROM clients WHERE name = ?', args: [CLIENTE] })
  await db.execute({ sql: 'INSERT INTO clients (name, created_at) VALUES (?, ?)', args: [CLIENTE, Math.floor(Date.now() / 1000)] })
  const deAlta = '(SELECT id FROM clients WHERE company = ?)'
  await db.execute({ sql: `DELETE FROM invoice_items WHERE invoice_id IN (SELECT id FROM invoices WHERE client_id IN ${deAlta})`, args: [ALTA] })
  await db.execute({ sql: `DELETE FROM invoices WHERE client_id IN ${deAlta}`, args: [ALTA] })
  await db.execute({ sql: `DELETE FROM project_milestones WHERE project_id IN (SELECT id FROM projects WHERE client_id IN ${deAlta})`, args: [ALTA] })
  await db.execute({ sql: `DELETE FROM projects WHERE client_id IN ${deAlta}`, args: [ALTA] })
  await db.execute({ sql: 'DELETE FROM clients WHERE company = ?', args: [ALTA] })
  await sesionAdmin(context)
})

test('la caja busca sin IA mientras se escribe', async ({ page }) => {
  await page.goto('/admin')
  await expect(page.locator('.asis-saludo')).toContainText('Mike')
  await page.locator('#asis-input').fill('dominios')
  const lista = page.locator('#asis-resultados')
  await expect(lista).toBeVisible()
  await expect(lista.locator('.es-ia')).toContainText('Preguntarle a la IA')
  await expect(lista.getByRole('option', { name: /Vencimientos/ })).toBeVisible()
  // La búsqueda no abre conversaciones ni gasta.
  const n = await db.execute('SELECT count(*) n FROM asistente_conversaciones')
  expect(Number(n.rows[0]!.n)).toBe(0)
})

test('una pregunta muestra los pasos, la respuesta y solo enlaces internos', async ({ page }) => {
  const errores = recogerErrores(page)
  await page.goto('/admin')
  await page.getByRole('button', { name: '¿Qué dominios vencen?' }).click({ force: true })
  const turno = page.locator('.turno').first()
  await expect(turno.locator('.turno-pasos')).toContainText('Revisando qué dominios vencen', { timeout: 60_000 })
  await expect(turno.locator('.turno-respuesta')).toContainText('dominios por vencer', { timeout: 60_000 })
  await expect(turno.locator('a.enlace', { hasText: 'Vencimientos' })).toHaveAttribute('href', '/admin/vencimientos')
  // El enlace externo que "escribió" el modelo queda como texto plano.
  await expect(turno.locator('a', { hasText: 'afuera' })).toHaveCount(0)
  await expect(turno.locator('.turno-pie')).toContainText('US$')
  await expect(page).toHaveURL(/\?c=/)
  expect(errores).toEqual([])
})

test('con conversación abierta la caja baja al final del hilo y vuelve al cerrarla', async ({ page }) => {
  await page.goto('/admin')
  const debajoDelHilo = () => page.evaluate(() => document.getElementById('asis-hilo')!.nextElementSibling?.id === 'asis-form')
  expect(await debajoDelHilo()).toBe(false)

  await page.getByRole('button', { name: '¿Qué dominios vencen?' }).click({ force: true })
  await expect(page.locator('.turno-respuesta').first()).toContainText('dominios por vencer', { timeout: 60_000 })
  expect(await debajoDelHilo()).toBe(true)
  await expect(page.locator('.asis-chips')).toBeHidden()
  // Las dos medidas en el mismo instante: la página se desplaza sola hasta el
  // turno, y medir una después de la otra comparaba dos momentos distintos.
  const separacion = await page.evaluate(() => {
    const turno = [...document.querySelectorAll('.turno')].at(-1)!.getBoundingClientRect()
    return document.getElementById('asis-form')!.getBoundingClientRect().top - turno.bottom
  })
  expect(separacion).toBeGreaterThan(0)

  // Al reabrirla desde Recientes, la caja ya está abajo.
  await page.reload()
  await expect(page.locator('.turno')).toHaveCount(1)
  expect(await debajoDelHilo()).toBe(true)

  await page.getByRole('button', { name: 'Nueva conversación' }).click({ force: true })
  expect(await debajoDelHilo()).toBe(false)
  await expect(page.locator('.asis-chips')).toBeVisible()
  await expect(page.locator('#asis-input')).toBeFocused()
})

test('crear una cuenta de cobro: tarjeta, aprobación y borrador en la base', async ({ page }) => {
  await page.goto('/admin')
  await page.locator('#asis-input').fill(`Ayúdame a crear una cuenta de cobro para ${CLIENTE} por el hito 2`)
  await page.locator('#asis-input').press('Enter')

  const tarjeta = page.locator('.turno-tarjeta')
  await expect(tarjeta).toBeVisible({ timeout: 60_000 })
  await expect(tarjeta.locator('.tc-cliente')).toHaveText(CLIENTE)
  await expect(tarjeta.locator('.tc-total')).toContainText('1.200.000')
  // El cliente de prueba no tiene NIT: la tarjeta lo dice en vez de inventarlo.
  await expect(tarjeta.locator('.tc-faltan')).toContainText('NIT')
  let cuentas = await db.execute({ sql: 'SELECT count(*) n FROM invoices i JOIN clients c ON c.id = i.client_id WHERE c.name = ?', args: [CLIENTE] })
  expect(Number(cuentas.rows[0]!.n)).toBe(0)

  // Al recargar, la propuesta sigue esperando: vive en la base, no en la pestaña.
  await page.reload()
  await expect(page.locator('.turno-tarjeta .boton-pri')).toBeVisible({ timeout: 10_000 })
  await expect(page.locator('.asis-recientes')).toContainText('Espera tu decisión')

  await page.locator('.turno-tarjeta .boton-pri').click({ force: true })
  await expect(page.locator('.turno-hecho')).toContainText('creada en borrador', { timeout: 60_000 })
  await expect(page.locator('.turno-respuesta').last()).toContainText('quedó en borrador')

  cuentas = await db.execute({ sql: `SELECT i.status, i.total_cents FROM invoices i JOIN clients c ON c.id = i.client_id WHERE c.name = ?`, args: [CLIENTE] })
  expect(cuentas.rows).toHaveLength(1)
  expect(cuentas.rows[0]).toMatchObject({ status: 'draft', total_cents: 120_000_000 })
  const audit = await db.execute(`SELECT count(*) n FROM security_events WHERE rule_id = 'asistente.propuesta_aprobada'`)
  expect(Number(audit.rows[0]!.n)).toBeGreaterThan(0)
})

test('descartar la propuesta no crea nada', async ({ page }) => {
  await page.goto('/admin')
  await page.locator('#asis-input').fill(`Crea una cuenta de cobro para ${CLIENTE}`)
  await page.locator('#asis-input').press('Enter')
  await expect(page.locator('.turno-tarjeta')).toBeVisible({ timeout: 60_000 })
  await page.getByRole('button', { name: 'Descartar' }).click({ force: true })
  await expect(page.locator('.turno-respuesta').last()).toContainText('no la creo', { timeout: 60_000 })
  const cuentas = await db.execute({ sql: 'SELECT count(*) n FROM invoices i JOIN clients c ON c.id = i.client_id WHERE c.name = ?', args: [CLIENTE] })
  expect(Number(cuentas.rows[0]!.n)).toBe(0)
})

test('cliente nuevo: los datos van en la tarjeta, un error no la gasta y pedir cambios no los borra', async ({ page }) => {
  await page.goto('/admin')
  await page.locator('#asis-input').fill('Cliente nuevo: Alta E2E SAS, NIT 900555111-2, página web por 3 millones, mitad de anticipo')
  await page.locator('#asis-input').press('Enter')

  const tarjeta = page.locator('.turno-tarjeta').last()
  await expect(tarjeta.locator('.tarjeta-alta')).toBeVisible({ timeout: 60_000 })
  await expect(tarjeta.locator('.tc-total')).toContainText('3.000.000')
  await expect(tarjeta.locator('.ta-valor')).toHaveText([/1\.500\.000/, /1\.500\.000/])
  // Lo que ya pegó en el chat no se le vuelve a pedir, y dice de dónde salió.
  await expect(tarjeta.getByLabel('NIT')).toHaveValue('900555111-2')
  await expect(tarjeta.locator('.del-chat')).toHaveText(['Tomado de lo que escribiste en el chat'])
  // Marcar la invitación cambia el botón: es lo único que sale del panel.
  const invitar = tarjeta.getByLabel(/Invitarlo al portal/)
  await expect(invitar).not.toBeChecked()
  await invitar.check({ force: true })
  await expect(tarjeta.locator('.boton-pri')).toHaveText('Aprobar, crear e invitar')
  await invitar.uncheck({ force: true })

  // Un correo mal escrito no gasta la propuesta.
  await tarjeta.getByLabel('Correo', { exact: true }).fill('ana@')
  await tarjeta.getByRole('button', { name: 'Aprobar y crear' }).click({ force: true })
  await expect(tarjeta.getByLabel('Correo', { exact: true })).toHaveAttribute('aria-invalid', 'true', { timeout: 60_000 })
  await expect(tarjeta.getByLabel('Correo', { exact: true })).toBeFocused()
  await expect(tarjeta.locator('.tarjeta-error')).toContainText('Revisa los datos')
  await expect(tarjeta.getByRole('button', { name: 'Aprobar y crear' })).toBeEnabled()
  const creados = () => db.execute({ sql: 'SELECT id, name, email, phone, billing_info FROM clients WHERE company = ?', args: [ALTA] })
  expect((await creados()).rows).toHaveLength(0)

  await tarjeta.getByLabel('Correo', { exact: true }).fill('ana@alta.e2e.test')
  await tarjeta.getByLabel('Celular').fill('310 555 0101')
  await page.locator('#asis-input').fill('el anticipo es del 40 %')
  await page.locator('#asis-input').press('Enter')
  await expect(page.locator('.turno-tarjeta')).toHaveCount(2, { timeout: 60_000 })
  await expect(page.locator('.turno-tarjeta').first().locator('.tarjeta-sello')).toHaveText('Pediste cambios')
  await expect(tarjeta.locator('.ta-valor')).toHaveText([/1\.200\.000/, /1\.800\.000/])
  await expect(tarjeta.getByLabel('Correo', { exact: true })).toHaveValue('ana@alta.e2e.test')

  await tarjeta.getByRole('button', { name: 'Aprobar y crear' }).click({ force: true })
  await expect(page.locator('.turno-hecho')).toContainText(`${ALTA} creado con su proyecto y 2 cuentas en borrador`, { timeout: 60_000 })
  await expect(page.locator('.turno-hecho a')).toHaveAttribute('href', /^\/admin\/projects\/\d+$/)
  await expect(tarjeta.locator('.tarjeta-sello')).toHaveText('Aprobada')

  const [cliente] = (await creados()).rows
  expect(cliente).toMatchObject({ name: 'Ana Prueba', email: 'ana@alta.e2e.test', phone: '+573105550101' })
  expect(JSON.parse(String(cliente!.billing_info))).toEqual({ NIT: '900555111-2' })
  const cuentas = await db.execute({ sql: 'SELECT status, total_cents FROM invoices WHERE client_id = ? ORDER BY id', args: [cliente!.id!] })
  expect(cuentas.rows.map((c) => [c.status, c.total_cents])).toEqual([['draft', 120_000_000], ['draft', 180_000_000]])
  // Lo escrito en la tarjeta no queda en la conversación.
  const guardado = await db.execute('SELECT mensajes, propuesta, respuesta FROM asistente_conversaciones')
  expect(JSON.stringify(guardado.rows)).not.toMatch(/ana@alta|555 ?0101/)
})

test('los datos de un cliente no pasan a la tarjeta de otro', async ({ page }) => {
  await page.goto('/admin')
  await page.locator('#asis-input').fill('Cliente nuevo: Alta E2E SAS, NIT 900555111-2, página web por 3 millones')
  await page.locator('#asis-input').press('Enter')
  const tarjeta = page.locator('.turno-tarjeta').last()
  await expect(tarjeta.getByLabel('NIT')).toHaveValue('900555111-2', { timeout: 60_000 })
  await tarjeta.getByLabel('Correo', { exact: true }).fill('ana@alta.e2e.test')

  await page.locator('#asis-input').fill('Mejor empecemos por otro cliente, la Ferretería Lejana')
  await page.locator('#asis-input').press('Enter')
  await expect(tarjeta.locator('.tc-cliente')).toHaveText('Ferretería Lejana', { timeout: 60_000 })
  await expect(tarjeta.getByLabel('Correo', { exact: true })).toHaveValue('')
  await expect(tarjeta.getByLabel('NIT')).toHaveValue('')
  // Al recargar tampoco: en el hilo hay dos altas y no se sabe de quién es cada dato.
  await page.reload()
  await expect(tarjeta.locator('.tc-cliente')).toHaveText('Ferretería Lejana')
  await expect(tarjeta.getByLabel('NIT')).toHaveValue('')
})

test('marcar un mensaje como leído: tarjeta de antes y después, sin el correo', async ({ page }) => {
  await db.execute(`DELETE FROM messages WHERE name = 'Remitente E2E'`)
  await db.execute({
    sql: 'INSERT INTO messages (name, email, subject, body, read, created_at) VALUES (?, ?, ?, ?, 0, ?)',
    args: ['Remitente E2E', 'remitente@e2e.test', 'Quiero una página', 'Hola', Math.floor(Date.now() / 1000)],
  })
  await page.goto('/admin')
  await page.locator('#asis-input').fill('Marca como leído el mensaje de Remitente E2E')
  await page.locator('#asis-input').press('Enter')

  const tarjeta = page.locator('.turno-tarjeta')
  await expect(tarjeta.locator('.tarjeta-cambio')).toBeVisible({ timeout: 60_000 })
  await expect(tarjeta.locator('.tm-fila')).toContainText('Remitente E2E')
  await expect(tarjeta.locator('.tm-antes')).toHaveText('Quiero una página')
  await expect(tarjeta.locator('.tm-despues')).toHaveText('Leído')
  await expect(tarjeta).not.toContainText('@e2e.test')
  let fila = await db.execute(`SELECT read FROM messages WHERE name = 'Remitente E2E'`)
  expect(Number(fila.rows[0]!.read)).toBe(0)

  await tarjeta.getByRole('button', { name: 'Aprobar y marcar' }).click({ force: true })
  await expect(page.locator('.turno-hecho')).toContainText('1 mensaje marcado como leído', { timeout: 60_000 })
  await expect(page.locator('.turno-hecho a')).toHaveAttribute('href', '/admin/messages')
  fila = await db.execute(`SELECT read FROM messages WHERE name = 'Remitente E2E'`)
  expect(Number(fila.rows[0]!.read)).toBe(1)
})

test('Ctrl+K en otra página abre la paleta y busca', async ({ page }) => {
  await page.goto('/admin/costs')
  await page.keyboard.press('Control+k')
  await expect(page.locator('#paleta')).toBeVisible()
  await page.locator('#paleta-input').fill('cuentas de cobro')
  await expect(page.locator('#paleta-resultados').getByRole('option', { name: /Cuentas de cobro/ })).toBeVisible()
})
