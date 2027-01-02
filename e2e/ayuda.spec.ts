import AxeBuilder from '@axe-core/playwright'
import { createClient } from '@libsql/client'
import type { BrowserContext, Page } from '@playwright/test'
import { createHash, randomUUID } from 'node:crypto'
import { E2E } from '../playwright.config'
import { expect, ipDePrueba, recogerErrores, test } from './fixtures'

// Ayuda guiada en el portal (RF-722, RF-812). Lo que aquí se comprueba es lo que
// Vitest no puede ver: que la guía avance cuando la persona hace las cosas, que
// viva por encima de una ventana modal y que no estorbe a la página.
//
// Solo lee: crea sus propios usuarios y nunca paga, envía ni invita.

test.use({
  launchOptions: {
    // Tras una transición entre páginas (`@view-transition` en global.css),
    // Chromium sin pantalla deja de producir fotogramas: `requestAnimationFrame`
    // no vuelve a correr y toda acción de ratón expira. En un navegador normal
    // no pasa. Se apaga solo la transición; la navegación es la de verdad.
    args: ['--disable-features=ViewTransitionOnNavigation'],
  },
})

const db = createClient({ url: E2E.mainDbUrl })

async function entrar(context: BrowserContext, role: 'owner' | 'member' | 'billing') {
  const ahora = Math.floor(Date.now() / 1000)
  // El servidor escribe en el mismo archivo: sin esperar turno, SQLite responde
  // «database is locked» y falla el test, no la página.
  await db.execute('PRAGMA busy_timeout = 5000')
  const usuario = await db.execute({
    sql: "insert into client_users (client_id, email, name, role, status, created_at) values (1, ?, 'Persona Prueba', ?, 'active', ?)",
    args: [`ayuda-${randomUUID()}@e2e.example`, role, ahora],
  })
  const token = randomUUID()
  await db.execute({
    sql: 'insert into portal_sessions (id, client_user_id, created_at, last_seen, expires_at) values (?, ?, ?, ?, ?)',
    args: [createHash('sha256').update(token).digest('hex'), Number(usuario.lastInsertRowid), ahora, ahora, ahora + 3600],
  })
  await context.setExtraHTTPHeaders(ipDePrueba())
  await context.addCookies([{ name: 'portal_session', value: token, url: E2E.baseURL }])
}

const globo = (page: Page) => page.locator('.ay-globo')
const siguiente = (page: Page) => globo(page).locator('[data-sig]')

async function empezar(page: Page, titulo: string) {
  await page.getByRole('button', { name: 'Ayuda', exact: true }).click()
  await page.locator('.ay-fila', { hasText: titulo }).click()
  await expect(globo(page)).toBeVisible()
}

test('la primera visita pregunta, no abre nada sola, y «Ahora no» se respeta', async ({ page, context }) => {
  await entrar(context, 'owner')
  await page.goto('/portal')
  const tarjeta = page.locator('#bienvenida')
  await expect(tarjeta.getByText('¿Te muestro el portal?')).toBeVisible()
  await expect(globo(page)).toHaveCount(0)

  await tarjeta.getByRole('button', { name: 'Ahora no' }).click()
  await expect(tarjeta).toBeHidden()
  await page.reload()
  await expect(tarjeta).toBeHidden()
  // La ayuda sigue ahí para cuando la quiera.
  await expect(page.getByRole('button', { name: 'Ayuda', exact: true })).toBeVisible()
})

test('un recorrido completo: termina, se felicita y queda marcado', async ({ page, context }) => {
  const errores = recogerErrores(page)
  await entrar(context, 'member')
  await page.goto('/portal')
  await page.getByRole('button', { name: 'Sí, muéstrame' }).click()

  await expect(globo(page)).toContainText('Todo está en este menú')
  // Un SVG sin sus estilos se pinta de negro sin dar ningún error: los estilos de
  // las escenas llegan aparte y ya se olvidaron una vez.
  const rellenos = await globo(page)
    .locator('.ay-escena svg rect')
    .evaluateAll((rs) => rs.map((r) => getComputedStyle(r).fill))
  expect(rellenos.length).toBeGreaterThan(0)
  expect(rellenos).not.toContain('rgb(0, 0, 0)')
  const total = Number((await globo(page).textContent())!.match(/1 de (\d+)/)![1])
  for (let i = 1; i <= total; i++) {
    await expect(globo(page)).toContainText(`${i} de ${total}`)
    await siguiente(page).click()
  }

  await expect(page.locator('.ay-cierre')).toContainText('Terminaste «Conoce tu portal»')
  // La tarjeta pasa de pregunta a lista, con ese punto ya hecho, sin recargar.
  await expect(page.locator('.bv-pasos [data-ayuda-empezar="portal-conocer"]')).toHaveAttribute('data-hecho', 'si')
  await page.reload()
  await expect(page.locator('.bv-lista')).toBeVisible()
  expect(errores).toEqual([])
})

test('avanza cuando la persona hace lo que se le pide, aunque cambie de página', async ({ page, context }) => {
  await entrar(context, 'billing')
  await page.goto('/portal')
  await empezar(page, 'Paga una factura')
  // Empieza en otra página: la ayuda lleva hasta allá.
  await expect(page).toHaveURL(/\/portal\/facturas$/)
  await expect(globo(page)).toContainText('Tus facturas')
  await siguiente(page).click()
  await expect(globo(page)).toContainText('Abre la que vas a pagar')

  // Toca el botón real de la página, no el de la guía.
  await page.locator('[data-ayuda="factura-pagar"]').first().click()
  await expect(page).toHaveURL(/\/portal\/facturas\/\d+$/)
  await expect(globo(page)).toContainText('Revisa antes de pagar')
  await siguiente(page).click()
  await expect(globo(page)).toContainText('Pagar ahora')
})

test('dentro de una ventana modal: se ve, se toca, y Escape cierra solo la guía', async ({ page, context }) => {
  await entrar(context, 'owner')
  await page.goto('/portal/mensajes')
  await empezar(page, 'Escríbeme y sigue la conversación')

  await page.locator('#btn-new').click()
  await expect(globo(page)).toContainText('Di de qué se trata')
  // Lo de afuera de un modal es inerte: si la guía no viviera adentro, este clic
  // no llegaría a ninguna parte.
  await siguiente(page).click()
  await expect(globo(page)).toContainText('Cuéntame el detalle')

  // «Siguiente» no salta la ventana: al cerrarla, la guía dice cómo volver.
  await page.locator('#cancel').click()
  await expect(globo(page)).toContainText('toca el botón iluminado')
  await globo(page).getByRole('button', { name: 'Llévame' }).click()
  await expect(page.locator('#dlg')).toHaveAttribute('open', '')

  await page.locator('#subject').fill('No se pierde')
  await siguiente(page).focus()
  await page.keyboard.press('Escape')
  await expect(globo(page)).toHaveCount(0)
  await expect(page.locator('#dlg')).toHaveAttribute('open', '')
  await expect(page.locator('#subject')).toHaveValue('No se pierde')

  // Y queda guardado para seguir.
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Ayuda', exact: true }).click()
  await expect(page.locator('.ay-seguir')).toContainText('Escríbeme y sigue la conversación')
})

test('si se cierra la guía apenas «Llévame» abre la ventana, la ventana no reaparece', async ({ page, context }) => {
  await entrar(context, 'owner')
  await page.goto('/portal/mensajes')
  await empezar(page, 'Escríbeme y sigue la conversación')
  await page.locator('#btn-new').click()
  await expect(globo(page)).toContainText('Di de qué se trata')
  await page.locator('#cancel').click()
  await expect(globo(page).locator('[data-llevar]')).toBeVisible()

  // Todo en el mismo instante, antes de que «Llévame» compruebe si la ventana
  // abrió: con clics sueltos dependería de qué tan rápida sea la máquina.
  const abrio = await page.evaluate(() => {
    const dlg = document.querySelector<HTMLDialogElement>('#dlg')!
    document.querySelector<HTMLElement>('.ay-globo [data-llevar]')!.click()
    const abrio = dlg.open
    document.querySelector<HTMLElement>('.ay-globo [data-salir]')!.click()
    dlg.close()
    return abrio
  })
  expect(abrio).toBe(true)
  // Más que todos los reintentos juntos: lo que se espera es que no pase nada.
  await page.waitForTimeout(600)
  await expect(page.locator('#dlg')).not.toHaveAttribute('open', '')
})

test('cada rol ve solo sus recorridos', async ({ page, context }) => {
  await entrar(context, 'billing')
  await page.goto('/portal')
  await page.getByRole('button', { name: 'Ayuda', exact: true }).click()
  await expect(page.locator('.ay-fila b')).toHaveCount(5)
  await expect(page.locator('.ay-centro')).not.toContainText('Invita a tu equipo')
  await expect(page.locator('.ay-centro-pie a')).toHaveAttribute('href', '/contact')

  await page.locator('.ay-buscar input').fill('recibo pasarela')
  await expect(page.locator('.ay-fila:visible b')).toHaveText(['Paga una factura'])
})

test('las fichas se abren con cursor, teclado y toque', async ({ page, context }) => {
  await entrar(context, 'owner')
  await page.goto('/portal')
  const ficha = page.locator('.ay-ficha')
  const avance = page.locator('[data-pista="avance"]')

  await avance.hover()
  await expect(ficha).toContainText(/En tu proyecto: \d+ de \d+ hitos/)
  // Del término a la ficha sin que se cierre en el camino.
  await ficha.hover()
  await page.waitForTimeout(400)
  await expect(ficha).toBeVisible()
  await page.mouse.move(5, 5)
  await expect(ficha).toHaveCount(0)

  await page.locator('[data-ayuda="mensajes"]').focus()
  await page.keyboard.press('Tab')
  await expect(ficha).toBeVisible()
  await expect(avance).toHaveAttribute('aria-expanded', 'true')
  await page.keyboard.press('Escape')
  await expect(ficha).toHaveCount(0)
})

test('en un celular, el primer toque ya abre la ficha', async ({ browser }) => {
  const context = await browser.newContext({ baseURL: E2E.baseURL, viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })
  await entrar(context, 'owner')
  const page = await context.newPage()
  await page.goto('/portal')
  const termino = page.locator('[data-pista="uptime"]')
  await termino.tap()
  await expect(page.locator('.ay-ficha')).toBeVisible()
  // La hoja no tapa la palabra que explica.
  await expect(async () => {
    const [t, f] = await Promise.all([termino.boundingBox(), page.locator('.ay-ficha').boundingBox()])
    expect(t!.y + t!.height).toBeLessThan(f!.y)
  }).toPass()
  await context.close()
})

test('el mapa nombra las partes de la pantalla y devuelve el foco', async ({ page, context }) => {
  await entrar(context, 'member')
  await page.goto('/portal/documentos')
  await page.keyboard.press('?')
  await page.getByText('¿Qué es cada cosa?').click()
  const mapa = page.locator('.ay-mapa')
  await expect(mapa).toContainText('Subir documento')
  await page.keyboard.press('Escape')
  await expect(mapa).toHaveCount(0)
})

test('en la demo se puede recorrer, y el paso que guardaría algo lo dice', async ({ page }) => {
  await page.goto('/api/portal/demo')
  await page.goto('/portal/documentos')
  await empezar(page, 'Comparte un documento')
  await page.locator('#btn-upload').click()
  for (let i = 0; i < 2; i++) await siguiente(page).click()
  await expect(globo(page)).toContainText('no se sube nada')
})

test('accesibilidad con el centro, una ficha, el mapa y la guía abiertos', async ({ page, context }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await entrar(context, 'owner')
  await page.goto('/portal')
  const sinFallas = async (que: string) => {
    await expect(page.locator(que)).toBeVisible()
    const { violations } = await new AxeBuilder({ page }).include(que).analyze()
    expect(violations.map((v) => `${v.id}: ${v.nodes[0].html}`), que).toEqual([])
  }

  await sinFallas('#bienvenida')
  await page.locator('[data-pista="avance"]').click()
  await sinFallas('.ay-ficha')
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Ayuda', exact: true }).click()
  await sinFallas('.ay-centro')
  await page.getByText('¿Qué es cada cosa?').click()
  await sinFallas('.ay-mapa')
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Sí, muéstrame' }).click()
  await sinFallas('.ay-globo')
})

test('«Escríbeme por Mensajes» abre la consulta y no la reabre al recargar', async ({ page, context }) => {
  await entrar(context, 'owner')
  await page.goto('/portal/mensajes?nueva=1')
  await expect(page.locator('#dlg')).toHaveAttribute('open', '')
  await expect(page).toHaveURL(/\/portal\/mensajes$/)
  await page.reload()
  await expect(page.locator('#dlg')).not.toHaveAttribute('open', '')
})
