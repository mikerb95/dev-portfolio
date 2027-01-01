import AxeBuilder from '@axe-core/playwright'
import { encode } from '@auth/core/jwt'
import { createClient } from '@libsql/client'
import type { BrowserContext, Page } from '@playwright/test'
import { randomUUID } from 'node:crypto'
import { E2E } from '../playwright.config'
import { entrarALaDemo, expect, ipDePrueba, recogerErrores, test } from './fixtures'

// Ayuda guiada del panel, de la demo y de las páginas públicas (RF-227, RF-048).
// Vitest ya revisa que cada selector exista; aquí se hace el trabajo de verdad
// siguiendo solo lo que dice el globo.

test.use({
  // Ver `ayuda.spec.ts`: sin pantalla, la transición entre páginas congela el ratón.
  launchOptions: { args: ['--disable-features=ViewTransitionOnNavigation'] },
})

// El servidor de desarrollo compila en frío cada página del recorrido.
test.describe.configure({ timeout: 120_000 })

const COOKIE = 'authjs.session-token'
const db = createClient({ url: E2E.mainDbUrl })

test.beforeAll(async () => {
  if (E2E.mainDbUrl.startsWith('file:')) await db.execute('PRAGMA busy_timeout = 5000')
})

async function panel(context: BrowserContext) {
  const login = 'nadie-e2e'
  const token = await encode({
    token: { name: login, sub: 'e2e-ayuda', login, sid: `e2e-ayuda-${randomUUID()}`, authTime: Date.now() },
    secret: E2E.authSecret,
    salt: COOKIE,
  })
  await context.setExtraHTTPHeaders(ipDePrueba())
  await context.addCookies([{ name: COOKIE, value: token, url: E2E.baseURL, httpOnly: true }])
}

const globo = (page: Page) => page.locator('.ay-globo')
const paso = (page: Page) => globo(page).locator('.ay-paso')
const siguiente = (page: Page) => globo(page).locator('[data-sig]')
const cierre = (page: Page) => page.locator('.ay-cierre')

/** Que el globo esté en ese paso y, si no pide nada más, pasar al siguiente. */
async function pasar(page: Page, titulo: string) {
  await expect(paso(page)).toHaveText(titulo, { timeout: 30_000 })
  await siguiente(page).click()
}

async function sinFallasDeAccesibilidad(page: Page, dentro: string) {
  const r = await new AxeBuilder({ page }).include(dentro).withTags(['wcag2a', 'wcag2aa']).analyze()
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' ')}`)).toEqual([])
}

test('una propuesta se arma, se envía y el cliente la lee siguiendo solo la ayuda', async ({ page, context, browser }) => {
  await panel(context)
  const errores = recogerErrores(page)

  await page.goto('/admin/plano?guia=admin-plano')
  await expect(paso(page)).toHaveText('Una propuesta nueva', { timeout: 30_000 })
  await page.locator('#nueva').click()
  await page.waitForURL(/\/admin\/plano\/\d+/)

  // La guía sigue sola en la página de la propuesta recién creada.
  await pasar(page, 'Pega la conversación')
  await expect(paso(page)).toHaveText('Que la IA la lea')
  await sinFallasDeAccesibilidad(page, '.ay-globo')
  await siguiente(page).click()
  await expect(paso(page)).toHaveText('Responde las preguntas')
  await page.locator('[data-bind="titulo"]').fill('Tienda de prueba')
  await page.locator('[data-bind="cliente.nombre"]').fill('Laura Ríos')
  await page.locator('[data-bind="contacto.contacto.nombre"]').fill('Laura Ríos')
  await page.locator('[data-ruta="base"][data-valor="negocio"]').click()
  await siguiente(page).click()
  for (const t of ['Cómo se paga', 'Las condiciones', 'Búscale huecos', 'El medidor']) await pasar(page, t)

  // Al terminar ofrece el que sigue, y es el de enviarla.
  await expect(cierre(page)).toContainText('Terminaste «Arma una propuesta a la medida»')
  await expect(cierre(page)).toContainText('Envía la propuesta')
  await cierre(page).getByRole('button', { name: 'Seguir' }).click()
  await pasar(page, 'Congela una versión')
  await expect(paso(page)).toHaveText('Envíala')
  await page.locator('[data-ayuda="enviar"]').click()
  await expect(page.locator('[data-ayuda="ver-cliente"]')).toBeVisible({ timeout: 30_000 })
  const enlace = await page.locator('[data-ayuda="ver-cliente"]').getAttribute('href')
  expect(enlace).toMatch(/\/propuesta\//)

  // El cliente: otro aparato, sin sesión de nada.
  const otro = await browser.newContext({ baseURL: E2E.baseURL, viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })
  await otro.route((url) => !['localhost', '127.0.0.1'].includes(url.hostname), (route) => route.abort())
  await otro.setExtraHTTPHeaders(ipDePrueba())
  const cliente = await otro.newPage()
  await cliente.goto(new URL(enlace!, E2E.baseURL).pathname)
  await cliente.locator('[data-ayuda-abrir]').first().click()
  await cliente.locator('.ay-fila').first().click()
  await expect(globo(cliente)).toBeVisible()
  for (let i = 0; i < 10 && !(await cierre(cliente).isVisible()); i++) {
    // Un paso que no aplica a esta propuesta se salta: nunca queda uno sin objetivo.
    await expect(globo(cliente)).not.toContainText('No encuentro esto')
    await siguiente(cliente).click()
    await cliente.waitForTimeout(500)
  }
  await expect(cierre(cliente)).toBeVisible()
  await otro.close()
  expect(errores).toEqual([])
})

test('una factura sin proyecto se crea con la guía encima de la ventana', async ({ page, context }) => {
  await panel(context)
  await page.goto('/admin/portal/facturas?guia=admin-factura')
  await expect(paso(page)).toHaveText('Empieza un borrador', { timeout: 30_000 })
  await page.locator('#btn-new').click()
  await expect(paso(page)).toHaveText('Para quién')
  // El globo vive dentro de la ventana modal: si no, quedaría inerte detrás.
  await expect(page.locator('dialog[open] .ay-globo')).toBeVisible()
  await siguiente(page).click()
  await expect(paso(page)).toHaveText('Qué cobras')
  await page.locator('#items .desc').fill('Mantenimiento')
  await page.locator('#items .price').fill('450000')
  await siguiente(page).click()
  await pasar(page, 'IVA')
  const respuesta = page.waitForResponse((r) => r.url().endsWith('/api/admin/portal/facturas') && r.request().method() === 'POST')
  await page.locator('#save').click()
  // «Sin proyecto» llegaba como el proyecto 0 y la base lo rechazaba.
  expect((await respuesta).status()).toBe(201)
  await expect(paso(page)).toHaveText('Emítela', { timeout: 30_000 })
  await db.execute(`DELETE FROM invoice_items WHERE description = 'Mantenimiento' AND unit_cents = 45000000`)
  await db.execute(`DELETE FROM invoices WHERE status = 'draft' AND total_cents = 45000000`)
})

test('Ctrl K encuentra la guía por como lo dice la gente, y la empieza', async ({ page, context }) => {
  await panel(context)
  await page.goto('/admin/projects')
  await page.keyboard.press('Control+k')
  await page.locator('#paleta-input').fill('como bloqueo una ip')
  const lista = page.locator('#paleta-resultados')
  await expect(lista.getByRole('option').nth(1)).toContainText('Bloquea y desbloquea una IP')
  // Dos letras no pueden casar con el medio de una palabra: «ip» en «suscripción».
  await expect(lista).not.toContainText('Registra un costo')
  await lista.getByRole('option').nth(1).click()
  await page.waitForURL(/\/admin\/security/)
  await expect(globo(page)).toBeVisible({ timeout: 30_000 })
  // Ya arrancó: la dirección queda limpia y recargar no la empieza de nuevo.
  await expect(page).not.toHaveURL(/guia=/)
})

test('la demo se recorre completa y nunca pide tocar algo que en ella no sirve', async ({ page, context }) => {
  await context.setExtraHTTPHeaders(ipDePrueba())
  const rechazadas: string[] = []
  page.on('response', (r) => r.status() >= 400 && r.url().startsWith(E2E.baseURL) && rechazadas.push(`${r.status()} ${r.url()}`))
  await entrarALaDemo(page)
  await page.goto('/admin?guia=demo-negocio')
  await pasar(page, 'Lo que entró')
  await pasar(page, 'Lo que queda')
  await pasar(page, 'Quién deja y quién no')
  for (const t of ['Todo de un proyecto junto', 'Lo que cuesta existir', 'Lo que se prometió']) {
    await expect(paso(page)).toHaveText(t, { timeout: 30_000 })
    const llevar = globo(page).locator('.ay-falta:not([hidden]) [data-llevar]')
    if (await llevar.isVisible().catch(() => false)) {
      await llevar.click()
      await expect(llevar).toBeHidden({ timeout: 40_000 })
      await expect(paso(page)).toHaveText(t)
    }
    await siguiente(page).click()
  }
  await expect(cierre(page)).toBeVisible()
  expect(rechazadas).toEqual([])
})

test('la leyenda de un diagrama dice qué es el símbolo que se señala', async ({ page }) => {
  await page.goto('/docs/diagrama-actividades')
  const rombo = page.locator('[data-n~="decision"]').first()
  await rombo.evaluate((e) => e.scrollIntoView({ block: 'center', behavior: 'instant' }))
  // Desplazarse esconde la ficha, y el desplazamiento suave sigue un momento más.
  await page.waitForTimeout(800)
  const c = (await rombo.boundingBox())!
  await page.mouse.move(c.x + c.width / 2 - 2, c.y + c.height / 2)
  await page.mouse.move(c.x + c.width / 2, c.y + c.height / 2)
  const ficha = page.locator('.notacion-ficha')
  await expect(ficha).toBeVisible()
  await expect(ficha).toContainText('Decisión')
  await expect(page.locator('.notacion-no').first()).toBeAttached()
  await page.keyboard.press('Escape')
  await expect(ficha).toBeHidden()
})

test('la guía de etapa productiva arma el cronograma con la persona', async ({ page }) => {
  await page.goto('/ep')
  await page.locator('[data-ayuda-abrir]').first().click()
  await page.locator('.ay-fila', { hasText: 'Arma tu cronograma' }).click()
  await pasar(page, 'Tu programa')
  await expect(paso(page)).toHaveText('Cuándo empiezas')
  await page.locator('#calc-inicio').fill('2027-01-18')
  await page.locator('#calc-inicio').blur()
  await expect(paso(page)).toHaveText('Genera las fechas')
  await sinFallasDeAccesibilidad(page, '.ay-globo')
  await page.getByRole('button', { name: 'Generar cronograma' }).click()
  await expect(paso(page)).toHaveText('Marca lo que entregas')
})

for (const [ruta, etiqueta] of [['/status', 'Uptime'], ['/en/status', 'Uptime']] as const) {
  test(`${ruta}: el mapa señala las partes y la ficha se lee con el teclado`, async ({ page }) => {
    await page.goto(ruta)
    await page.locator('[data-ayuda-mapa]').first().click()
    const mapa = page.locator('.ay-mapa')
    await expect(mapa).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(mapa).toBeHidden()
    // Quien abrió el mapa sigue donde estaba.
    await expect(page.locator('[data-ayuda-mapa]').first()).toBeFocused()
    const pista = page.locator('.pista[data-pista="uptime"]').first()
    // Con la tecla de verdad: enfocar por código no cuenta como usar el teclado.
    await expect(async () => {
      await pista.focus()
      await page.keyboard.press('Shift+Tab')
      await page.keyboard.press('Tab')
      await expect(pista).toBeFocused({ timeout: 500 })
    }).toPass()
    const ficha = page.locator('.ay-ficha')
    await expect(ficha).toBeVisible()
    await expect(ficha).toContainText(etiqueta)
    await sinFallasDeAccesibilidad(page, '.ay-ficha')
  })
}
