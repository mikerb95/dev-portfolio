import AxeBuilder from '@axe-core/playwright'
import type { Browser, Page } from '@playwright/test'
import { E2E } from '../playwright.config'
import { expect, ipDePrueba, recogerErrores, test } from './fixtures'

// Ayuda guiada del laboratorio (RF-511). Lo propio de esta superficie: un
// recorrido repartido entre dos aparatos, un consentimiento que nadie puede dar
// por la persona y páginas que salen de caché, iguales para todos.

test.use({
  // Ver `ayuda.spec.ts`: sin pantalla, la transición entre páginas congela el ratón.
  launchOptions: { args: ['--disable-features=ViewTransitionOnNavigation'] },
})

// Dos y tres navegadores a la vez, y varias páginas que el servidor compila en frío.
test.describe.configure({ timeout: 90_000 })

const globo = (page: Page) => page.locator('.ay-globo')
const siguiente = (page: Page) => globo(page).locator('[data-sig]')
const fila = (page: Page, titulo: string) => page.locator('.ay-fila', { hasText: titulo })
const abrirAyuda = (page: Page) => page.locator('[data-ayuda-abrir]').click()

/** Crear sala y entrar a ella tienen límite por IP: cada test usa la suya. */
async function preparar(page: Page) {
  await page.context().setExtraHTTPHeaders(ipDePrueba())
  // La sugerencia de idioma es de otra cosa y se pone encima de todo.
  await page.context().addInitScript(() => localStorage.setItem('lang-prompt-dismissed', '1'))
}

/** Otro aparato: contexto aparte, sin cookies ni almacenamiento compartidos. */
async function celular(browser: Browser) {
  const context = await browser.newContext({ baseURL: E2E.baseURL, viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })
  await context.route((url) => !['localhost', '127.0.0.1'].includes(url.hostname), (route) => route.abort())
  const page = await context.newPage()
  await preparar(page)
  return page
}

async function crearSala(page: Page) {
  await page.goto('/lab/fingerprint')
  await page.locator('#consent').check()
  await page.locator('#create-room').click()
  await page.waitForURL('**/board')
  return page.url().replace(/\/board$/, '')
}

async function entrar(page: Page, sala: string) {
  await page.goto(sala)
  await page.locator('#accept').click()
  await expect(page.locator('#result')).toBeVisible()
}

test('medir: sigue de la entrada al tablero cuando la persona acepta y crea su sala', async ({ page }) => {
  const errores = recogerErrores(page)
  await preparar(page)
  await page.goto('/lab/fingerprint')
  await abrirAyuda(page)
  await fila(page, 'Mide tu huella').click()
  await expect(globo(page)).toContainText('Esto es lo que se mide')
  await siguiente(page).click()
  await expect(globo(page)).toContainText('2 de 4')

  // Avanza con la casilla de verdad, y salta de página con el botón de verdad.
  await page.locator('#consent').check()
  await expect(globo(page)).toContainText('Abre tu sala')
  await page.locator('#create-room').click()
  await page.waitForURL('**/board')
  await expect(globo(page)).toContainText('En tu celular')
  await siguiente(page).click()
  await expect(page.locator('.ay-cierre')).toContainText('Terminaste «Mide tu huella»')
  expect(errores).toEqual([])
})

test('la ayuda nunca acepta por la persona, ni con «Llévame»', async ({ page }) => {
  await preparar(page)
  await page.goto('/lab')
  await abrirAyuda(page)
  await fila(page, 'Compara dispositivos').click()
  await expect(globo(page)).toBeVisible()

  // Desde otra página lo único que hace es llevar a la entrada y señalar.
  const llevar = globo(page).getByRole('button', { name: 'Llévame' })
  if (await llevar.isVisible().catch(() => false)) await llevar.click()
  await expect(page).toHaveURL(/\/lab\/fingerprint$/)
  await expect(globo(page)).toBeVisible()
  await page.waitForTimeout(800)
  await expect(globo(page).getByRole('button', { name: 'Llévame' })).toHaveCount(0)
  await expect(page.locator('#consent')).not.toBeChecked()
  await expect(page.locator('#create-room')).toBeDisabled()
  await expect(page).toHaveURL(/\/lab\/fingerprint$/)
})

test('comparar: el tablero avanza solo con lo que pasa en el celular', async ({ page, browser }) => {
  await preparar(page)
  const sala = await crearSala(page)
  await abrirAyuda(page)
  await fila(page, 'Compara dispositivos').click()
  await expect(globo(page)).toContainText('Entra con tu celular')

  const cel = await celular(browser)
  await cel.goto(sala)
  await abrirAyuda(cel)
  await fila(cel, 'Lee tu resultado').click()
  await expect(globo(cel)).toContainText('Tú decides si entras')
  await cel.locator('#accept').click()
  await expect(globo(cel)).toContainText('Este es tu número')

  // Nadie tocó el computador.
  await expect(globo(page)).toContainText('Ya llegó', { timeout: 15_000 })
  await siguiente(page).click()
  await expect(globo(page)).toContainText('Intenta que no te reconozca')

  // El mismo aparato, sin nada guardado: lo delata su navegador.
  const incognito = await celular(browser)
  await entrar(incognito, sala)
  await expect(globo(page)).toContainText('Te reconoció', { timeout: 15_000 })
  await expect(page.locator('#devices .fp-card')).toHaveCount(1)
  await siguiente(page).click()
  await expect(page.locator('.ay-cierre')).toContainText('Terminaste «Compara dispositivos»')
  await cel.context().close()
  await incognito.context().close()
})

test('si la sala vence a mitad de camino, la guía lo dice y ofrece otra', async ({ page }) => {
  await preparar(page)
  await crearSala(page)
  await abrirAyuda(page)
  await fila(page, 'Compara dispositivos').click()
  await expect(globo(page)).toContainText('Entra con tu celular')

  // Lo que contesta el servidor a las dos horas. Borrarla en la base desde aquí
  // le bloquearía el archivo al servidor en medio de otro test.
  await page.route(/\/api\/lab\/fp\/\w+$/, (r) => r.fulfill({ status: 404, json: { error: 'sala no encontrada o expirada' } }))
  await expect(page.locator('#board-expired')).toBeVisible({ timeout: 15_000 })
  await expect(globo(page)).toContainText('Esta sala ya venció')
  await globo(page).getByRole('button', { name: 'Crear otra sala' }).click()
  await expect(page).toHaveURL(/\/lab\/fingerprint$/)
  await expect(globo(page)).toContainText('Mide tu huella')
})

test('en la sala, cada señal se explica con el dato que se leyó', async ({ page, browser }) => {
  await preparar(page)
  const sala = await crearSala(page)
  const cel = await celular(browser)
  await entrar(cel, sala)
  await expect(cel.locator('#signals .pista')).toHaveCount(12)
  await cel.locator('#signals [data-pista="senal-timezone"]').tap()
  const ficha = cel.locator('.ay-ficha')
  await expect(ficha).toContainText('1 de cada 8')
  await cel.keyboard.press('Escape')
  await cel.locator('[data-pista="rareza"]').tap()
  await expect(ficha.locator('canvas')).toBeVisible()
  await expect(ficha).toContainText(/Con \d+ de 12 señales/, { timeout: 15_000 })
  await cel.context().close()
})

const RESULTADOS = { reachability: 'pass', tls: 'fail', robots: 'warn' }

/** El analizador sale a internet: aquí se contesta con resultados inventados. */
async function simularAnalisis(page: Page) {
  await page.route('**/api/lab/site-check', (r) => {
    const lineas = [
      { type: 'start', total: 12, target: { host: 'ejemplo.com' } },
      ...Object.entries(RESULTADOS).map(([id, status]) => ({ type: 'result', result: { id, label: id, status, summary: 'Resumen', ms: 10 } })),
      { type: 'done' },
    ]
    return r.fulfill({ contentType: 'application/x-ndjson', body: lineas.map((l) => JSON.stringify(l)).join('\n') + '\n' })
  })
}

test('analizador: el recorrido, y cada prueba se enciende con su resultado', async ({ page }) => {
  await preparar(page)
  await simularAnalisis(page)
  await page.goto('/lab/site-check')
  const prueba = (id: string) => page.locator(`#site-check-tests [data-prueba="${id}"]`)
  await expect(page.locator('#site-check-tests [data-prueba]')).toHaveCount(12)
  await expect(prueba('tls')).not.toHaveAttribute('data-estado', /.+/)

  await abrirAyuda(page)
  await fila(page, 'Revisa tu sitio').click()
  await expect(globo(page)).toContainText('Escribe tu dominio')
  await page.locator('#site-check-input').fill('ejemplo.com')
  await page.keyboard.press('Tab')
  await expect(globo(page)).toContainText('Pon a correr las pruebas')
  await page.locator('#site-check-submit').click()
  await expect(globo(page)).toContainText('Lee lo que salió')
  await siguiente(page).click()
  await page.locator('.ay-cierre [data-cerrar]').click()

  for (const [id, estado] of Object.entries(RESULTADOS)) await expect(prueba(id)).toHaveAttribute('data-estado', estado)
  await prueba('tls').locator('.pista').click()
  await expect(page.locator('.ay-ficha')).toContainText('En este sitio hay que arreglarlo')
})

test('/lab: las figuras con su propia marca no se vuelven fichas, y el mapa nombra las partes', async ({ page }) => {
  await preparar(page)
  await page.goto('/lab')
  await page.locator('[data-pista="pipelines"]').click()
  await expect(page.locator('.ay-ficha')).toBeVisible()
  await page.keyboard.press('Escape')

  const pista = page.locator('.pp[data-pista]').first()
  if (await pista.count()) {
    await pista.scrollIntoViewIfNeeded()
    await pista.click()
    await page.waitForTimeout(400)
    await expect(page.locator('.ay-ficha')).toHaveCount(0)
  }

  await abrirAyuda(page)
  await page.getByText('¿Qué es cada cosa?').click()
  await expect(page.locator('.ay-mapa')).toContainText('Banco de ensayo')
})

test('en inglés, la ayuda y los nombres de las señales también', async ({ page, browser }) => {
  await preparar(page)
  await page.goto('/en/lab/fingerprint')
  await abrirAyuda(page)
  await expect(fila(page, 'Measure your fingerprint')).toBeVisible()
  await expect(page.locator('.ay-centro')).not.toContainText(/[áéíóúñ¿]/)
  await page.keyboard.press('Escape')

  await page.locator('#consent').check()
  await page.locator('#create-room').click()
  await page.waitForURL('**/en/lab/fingerprint/*/board')
  const cel = await celular(browser)
  await entrar(cel, page.url().replace(/\/board$/, ''))
  await expect(cel.locator('#signals')).toContainText('Time zone')
  await expect(cel.locator('#signals')).not.toContainText('Zona horaria')
  await cel.context().close()
})

test('nada de la ayuda se descarga hasta que se usa', async ({ page }) => {
  const pedidos: string[] = []
  page.on('request', (r) => pedidos.push(r.url()))
  await preparar(page)
  await page.goto('/lab/fingerprint', { waitUntil: 'networkidle' })
  // Los textos y los explicadores pesan más que la página: solo viajan si hacen falta.
  const pesados = () => pedidos.filter((u) => /data\/ayuda\/lab-(es|en)|ayuda\/ui\/(centro|recorrido|pistas)|motion\/ayuda\/(multitud|mutante|trazo)/.test(u))
  expect(pesados()).toEqual([])
  await abrirAyuda(page)
  await expect(page.locator('.ay-centro')).toBeVisible()
  expect(pesados().length).toBeGreaterThan(0)
  expect(pesados().join()).not.toContain('lab-en')
})

for (const tema of ['dark', 'light'] as const) {
  test(`accesibilidad en ${tema === 'dark' ? 'oscuro' : 'claro'}`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: tema })
    await preparar(page)
    const sinFallas = async (que: string) => {
      await expect(page.locator(que).first()).toBeVisible()
      const { violations } = await new AxeBuilder({ page }).include(que).analyze()
      expect(violations.map((v) => `${v.id}: ${v.nodes[0].html}`), que).toEqual([])
    }

    await page.goto('/lab/fingerprint')
    for (const id of ['bits', 'senal-canvas', 'senal-audio', 'senal-fonts']) {
      await page.locator(`[data-pista="${id}"]`).click()
      await sinFallas('.ay-ficha')
      await page.keyboard.press('Escape')
    }
    await abrirAyuda(page)
    await sinFallas('.ay-centro')
    await fila(page, 'Mide tu huella').click()
    await sinFallas('.ay-globo')
    await page.keyboard.press('Escape')
    await expect(globo(page)).toHaveCount(0)

    await simularAnalisis(page)
    await page.goto('/lab/site-check')
    await page.locator('#site-check-input').fill('ejemplo.com')
    await page.locator('#site-check-submit').click()
    await expect(page.locator('#site-check-tests [data-estado]')).toHaveCount(3)
    await sinFallas('#site-check-tests')
    await page.goto('/lab')
    for (const id of ['pipelines', 'repetidos']) {
      await page.locator(`[data-pista="${id}"]`).first().click()
      await sinFallas('.ay-ficha')
      await page.keyboard.press('Escape')
    }
  })
}
