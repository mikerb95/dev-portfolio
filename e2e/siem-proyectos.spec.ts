import { encode } from '@auth/core/jwt'
import { createClient } from '@libsql/client'
import type { BrowserContext, Page } from '@playwright/test'
import { createHmac, randomUUID } from 'node:crypto'
import { E2E } from '../playwright.config'
import { expect, recogerErrores, test } from './fixtures'

// Otro proyecto reporta un aviso de seguridad, de punta a punta: genero su clave
// en el panel, el proyecto firma con ella y el aviso aparece en /admin/security.
// NTFY_TOPIC va vacío en los e2e: no suena ningún celular.

const COOKIE = 'authjs.session-token'
const db = createClient({ url: E2E.mainDbUrl })
const TITULO = 'Proyecto vigilado e2e'

async function sesionAdmin(context: BrowserContext) {
  const login = 'nadie-e2e'
  const token = await encode({
    token: { name: login, sub: 'e2e-siem', login, sid: `e2e-siem-${randomUUID()}`, authTime: Date.now() },
    secret: E2E.authSecret,
    salt: COOKIE,
  })
  await context.addCookies([{ name: COOKIE, value: token, url: E2E.baseURL, httpOnly: true }])
}

/** `/admin` no produce frames en headless: sin `force`, el clic espera para siempre. */
const pulsar = (page: Page, nombre: string) => page.locator('#proyectos').getByRole('button', { name: nombre }).first().click({ force: true })

test.beforeAll(async () => {
  await db.execute('PRAGMA busy_timeout = 5000')
  await db.execute(`DELETE FROM security_reports WHERE project_id IN (SELECT id FROM projects WHERE slug = 'e2e-vigilado')`)
  await db.execute(`DELETE FROM security_sites WHERE project_id IN (SELECT id FROM projects WHERE slug = 'e2e-vigilado')`)
  await db.execute(`DELETE FROM projects WHERE slug = 'e2e-vigilado'`)
  await db.execute({ sql: `INSERT INTO projects (slug, title, description) VALUES ('e2e-vigilado', ?, 'e2e')`, args: [TITULO] })
})

test('genero la clave, el proyecto avisa y lo atiendo en el panel', async ({ page, context, request }) => {
  const errores = recogerErrores(page)
  await sesionAdmin(context)
  await page.goto('/admin/security')
  const seccion = page.locator('#proyectos')

  await seccion.locator('#nuevo-sitio').selectOption({ label: TITULO })
  await pulsar(page, 'Generar clave')
  const variables = seccion.locator('[data-env]')
  await expect(variables).toContainText('CODEBYMIKE_PROYECTO=e2e-vigilado')
  const secreto = /CODEBYMIKE_SECRETO=([0-9a-f]{64})/.exec((await variables.textContent())!)![1]!

  const cuerpo = JSON.stringify({ id: randomUUID(), tipo: 'fuerza_bruta', gravedad: 'critica', hora: new Date().toISOString() })
  const enviar = (clave: string) => {
    const hora = Date.now()
    return request.post('/api/security/ingest', {
      data: cuerpo,
      headers: {
        'content-type': 'application/json',
        'x-siem-project': 'e2e-vigilado',
        'x-siem-timestamp': String(hora),
        'x-siem-signature': createHmac('sha256', clave).update(`${hora}.${cuerpo}`).digest('hex'),
      },
    })
  }
  expect((await enviar('0'.repeat(64))).status()).toBe(401)
  expect(await (await enviar(secreto)).json()).toEqual({ ok: true, duplicado: false })
  expect(await (await enviar(secreto)).json()).toEqual({ ok: true, duplicado: true })

  await page.reload()
  const aviso = seccion.locator('.reporte-row')
  await expect(aviso).toHaveCount(1)
  await expect(aviso).toContainText(`${TITULO}: Adivinando contraseñas`)
  // La clave no se vuelve a mostrar.
  await expect(page.locator('body')).not.toContainText(secreto)

  await pulsar(page, 'Ya lo atendí')
  await expect(aviso).toHaveCount(0)
  await page.reload()
  await expect(seccion.locator('.reporte-row')).toHaveCount(0)

  await pulsar(page, 'Pausar')
  await expect(seccion).toContainText('en pausa')
  expect((await enviar(secreto)).status()).toBe(401)
  expect(errores).toEqual([])
})
