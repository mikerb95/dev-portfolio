import { encode } from '@auth/core/jwt'
import { createClient } from '@libsql/client'
import type { BrowserContext, Page } from '@playwright/test'
import { randomUUID } from 'node:crypto'
import { E2E } from '../playwright.config'
import { entrarALaDemo, expect, recogerErrores, test } from './fixtures'

// Vencimientos de punta a punta (RF-410): página, simulador, fichas y los
// botones que escriben. Las reglas se prueban en tests/vencimientos.test.ts;
// aquí, que el cableado del navegador siga vivo y que lo que se guarda en la
// base sea lo que se pidió.
//
// Nada de aquí pregunta al registro de dominios: eso saldría a internet, y ya
// está probado con un registro simulado en tests/vencimientos-chequeo-db.test.ts.
//
// Dentro de /admin los clics van con force: true (el panel no produce frames en
// headless, ver e2e/infra.spec.ts).

const COOKIE = 'authjs.session-token'
const NOMBRE = 'Llave E2E de mapas'
const db = createClient({ url: E2E.mainDbUrl })

async function sesionAdmin(context: BrowserContext) {
  const login = 'nadie-e2e'
  const token = await encode({
    token: { name: login, sub: 'e2e-vencimientos', login, sid: `e2e-vencimientos-${randomUUID()}`, authTime: Date.now() },
    secret: E2E.authSecret,
    salt: COOKIE,
  })
  await context.addCookies([{ name: COOKIE, value: token, url: E2E.baseURL, httpOnly: true }])
}

/** 'YYYY-MM-DD' dentro de tantos días, como la escribe un campo de fecha. */
const enDias = (n: number) => new Date(Date.now() + n * 86_400_000).toISOString().slice(0, 10)

const fila = async () =>
  (await db.execute({ sql: 'SELECT category, auto_renew, renewal_date, secrets FROM project_services WHERE name = ?', args: [NOMBRE] })).rows

const cuantos = async (page: Page, estado: string) => Number(await page.locator(`[data-n="${estado}"]`).textContent())

test.describe('vencimientos', () => {
  test.describe.configure({ mode: 'serial' })

  test.beforeAll(async () => {
    // Solo en archivo: sqld (E2E_DB_MODE=server) no acepta este PRAGMA ni lo necesita.
    if (E2E.mainDbUrl.startsWith('file:')) await db.execute('PRAGMA busy_timeout = 5000')
    await db.execute({ sql: 'DELETE FROM project_services WHERE name = ?', args: [NOMBRE] })
  })

  // La base es de todas las suites: una llave a punto de vencer cambiaría el inicio del panel.
  test.afterAll(async () => {
    await db.execute({ sql: 'DELETE FROM project_services WHERE name = ?', args: [NOMBRE] })
  })

  test.beforeEach(async ({ context }) => sesionAdmin(context))

  test('el enlace viejo de Dominios lleva a la página nueva', async ({ page }) => {
    const r = await page.request.get('/admin/domains', { maxRedirects: 0, failOnStatusCode: false })
    expect(r.status()).toBe(301)
    expect(r.headers()['location']).toBe('/admin/vencimientos')
  })

  test('adelantar el tiempo mueve los estados y volver los deja como estaban', async ({ page }) => {
    const errores = recogerErrores(page)
    await page.goto('/admin/vencimientos')
    await expect(page.locator('.rs-titulo')).toBeVisible()
    const antes = await cuantos(page, 'overdue')
    const dia = await page.locator('[data-pantalla-dia]').textContent()

    await page.locator('[data-dia-rango]').fill('90')
    // Tres meses sin hacer nada: tiene que haber más cosas vencidas que hoy.
    await expect.poll(() => cuantos(page, 'overdue')).toBeGreaterThan(antes)
    await expect(page.locator('[data-pantalla-dia]')).not.toHaveText(dia!)

    await page.locator('[data-volver]').click({ force: true })
    await expect.poll(() => cuantos(page, 'overdue')).toBe(antes)
    await expect(page.locator('[data-pantalla-dia]')).toHaveText(dia!)
    expect(errores).toEqual([])
  })

  test('las fichas se abren y se cierran con el teclado, y devuelven el foco', async ({ page }) => {
    await page.goto('/admin/vencimientos')
    const canal = page.locator('.rs-canal').first()
    await canal.focus()
    await expect(page.locator('.vz-ficha')).toContainText('Al celular')
    // Lo siguiente con Tab son los botones de la ficha, no el resto de la página.
    await page.keyboard.press('Tab')
    expect(await page.evaluate(() => Boolean(document.activeElement?.closest('.vz-ficha')))).toBe(true)
    await page.keyboard.press('Escape')
    await expect(page.locator('.vz-ficha')).toHaveCount(0)
    await expect(canal).toBeFocused()
  })

  test('anotar una llave frena la llave pegada y guarda solo el nombre y la fecha', async ({ page }) => {
    await page.goto('/admin/vencimientos')
    await page.locator('.rs-botones [data-accion="anotar"]').click({ force: true })
    const caja = page.locator('[data-anotar]')
    await expect(caja).toBeVisible()
    await caja.locator('input[value="llave"]').check({ force: true })

    // Armada a trozos: escrita entera, un buscador de secretos la tomaría por real.
    await caja.locator('[name="nombre"]').fill(['sk', 'prueba0000prueba0000'].join('-'))
    await caja.locator('[name="fecha"]').fill(enDias(40))
    await caja.locator('[data-an-guardar]').click({ force: true })
    await expect(caja.locator('[data-an-error]')).toContainText('parece la llave misma')
    expect(await fila()).toHaveLength(0)

    await caja.locator('[name="nombre"]').fill(NOMBRE)
    await expect(caja.locator('[data-an-error]')).toBeHidden()
    await expect(caja.locator('[data-an-aviso]')).toContainText('Avisará el')
    await caja.locator('[data-an-guardar]').click({ force: true })
    // La página se recarga sola y la llave ya está en la lista.
    await expect(page.locator('.ls-fila', { hasText: NOMBRE })).toHaveCount(1, { timeout: 20_000 })

    const [f] = await fila()
    expect(f).toMatchObject({ category: 'token', auto_renew: 0, secrets: null })
    expect(new Date(Number(f!.renewal_date) * 1000).toISOString().slice(0, 10)).toBe(enDias(40))
  })

  test('cambiar una fecha desde la lista la guarda y se ve sin recargar', async ({ page }) => {
    await page.goto('/admin/vencimientos')
    await page.locator('[data-filtro="llave"]').click({ force: true })
    const renglon = page.locator('.ls-fila', { hasText: NOMBRE })
    await expect(renglon).toBeVisible()
    // Filtrar por llaves esconde lo demás.
    await expect(page.locator('.ls-fila[data-tipo="dominio"]:visible')).toHaveCount(0)
    const antes = await renglon.locator('[data-ls-fecha]').textContent()

    await renglon.locator('[data-accion="fecha"]').click({ force: true })
    const caja = page.locator('[data-anotar]')
    await expect(caja.locator('[data-an-titulo]')).toContainText(NOMBRE)
    await expect(caja.locator('[name="fecha"]')).toHaveValue(enDias(40))
    await caja.locator('[name="fecha"]').fill(enDias(5))
    await caja.locator('[data-an-guardar]').click({ force: true })

    await expect(renglon.locator('[data-ls-fecha]')).not.toHaveText(antes!)
    await expect(renglon).toHaveAttribute('data-estado', 'critical')
    const [f] = await fila()
    expect(new Date(Number(f!.renewal_date) * 1000).toISOString().slice(0, 10)).toBe(enDias(5))
  })

  test('sin canales conectados, el aviso de prueba lo dice en vez de fingir que salió', async ({ page }) => {
    await page.goto('/admin/vencimientos')
    await page.locator('.rs-botones [data-accion="probar"]').click({ force: true })
    await expect(page.locator('.vz-toast')).toContainText('No hay ningún canal conectado', { timeout: 20_000 })
  })

  test('sin JavaScript la página sigue diciendo qué hay que atender', async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false, baseURL: E2E.baseURL })
    await sesionAdmin(context)
    const page = await context.newPage()
    await page.goto('/admin/vencimientos')
    await expect(page.locator('.rs-titulo')).toBeVisible()
    await expect(page.locator('.hz-marca').first()).toBeVisible()
    await expect(page.locator('.ls-fila').first()).toBeVisible()
    await context.close()
  })
})

test('en la demo se ve todo y no se puede escribir nada', async ({ page }) => {
  await entrarALaDemo(page)
  await page.goto('/admin/vencimientos')
  await expect(page.locator('.hz-marca').first()).toBeVisible()
  await expect(page.locator('[data-accion]')).toHaveCount(0)
  await expect(page.locator('[data-anotar]')).toHaveCount(0)
  expect(await page.content()).not.toContain(E2E.sentinel)
  for (const [metodo, ruta] of [['POST', '/api/admin/costs'], ['PUT', '/api/admin/costs'], ['POST', '/api/admin/services/1/refresh-expiry'], ['PUT', '/api/cron/domain-check']] as const) {
    const r = await page.request.fetch(ruta, { method: metodo, data: {}, maxRedirects: 0, failOnStatusCode: false })
    expect([401, 403], `${metodo} ${ruta}`).toContain(r.status())
  }
})
