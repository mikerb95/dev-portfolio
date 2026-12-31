import { entrarALaDemo, expect, test } from './fixtures'
import { E2E } from '../playwright.config'

// Las tres garantías de la demo (ver src/lib/demo.ts):
//  1. Los datos salen de otra base.
//  2. Solo lectura.
//  3. Las rutas sensibles están vetadas aunque sean GET.
// Cada una se verifica por separado: ninguna basta sola.
//
// Las peticiones van por `page.request` y no por el fixture `request`: este
// último corre en otro contexto y no lleva la cookie del pase, con lo que los
// 403 saldrían por falta de sesión y el test pasaría sin probar nada.

test.describe('demo · acceso', () => {
  test('el formulario de /demo abre el panel', async ({ page }) => {
    await entrarALaDemo(page)
    await expect(page.locator('text=Modo demo')).toBeVisible()
  })

  test('sin pasar por /demo el panel sigue cerrado', async ({ page }) => {
    await page.goto('/admin')
    await expect(page).toHaveURL(/\/login/)
  })

  test('un pase inventado no abre nada', async ({ page, context }) => {
    await context.addCookies([
      {
        name: 'demo_session',
        // Caduca en 2100 y la firma es basura: debe rebotar igual.
        value: `4102444800.${'a'.repeat(64)}`,
        url: E2E.baseURL,
      },
    ])
    await page.goto('/admin')
    await expect(page).toHaveURL(/\/login/)
  })

  test('el panel en demo tampoco es indexable', async ({ page }) => {
    await entrarALaDemo(page)
    const res = await page.request.get('/admin')
    expect(res.status()).toBe(200)
    expect(res.headers()['x-robots-tag']).toContain('noindex')
    // Ni en la caché del navegador ni en un proxy compartido: el middleware
    // pone `private, no-store` a toda respuesta privada que no diga otra cosa.
    expect(res.headers()['cache-control']).toContain('no-store')
  })
})

test.describe('demo · aislamiento de datos', () => {
  test('el panel muestra los datos ficticios', async ({ page }) => {
    await entrarALaDemo(page)
    await page.goto('/admin/clients')
    await expect(page.getByText('Cafetería Altiplano').first()).toBeVisible()
  })

  test('ningún dato de la base principal aparece en la demo', async ({ page }) => {
    await entrarALaDemo(page)

    for (const path of ['/admin', '/admin/vencimientos', '/admin/clients', '/admin/projects', '/admin/costs', '/admin/monitors', '/admin/vida', '/admin/resumen']) {
      await page.goto(path)
      const html = await page.content()
      expect(html, `${path} filtró datos de la base principal`).not.toContain(E2E.sentinel)
    }
  })

  test('las páginas públicas leen la base principal, no la demo', async ({ page }) => {
    // Aunque el visitante lleve pase: fuera de /admin la demo no aplica.
    await entrarALaDemo(page)
    await page.goto('/status')
    expect(await page.content()).toContain(E2E.sentinel)
  })
})

test.describe('demo · solo lectura', () => {
  test('ningún método de escritura pasa', async ({ page }) => {
    await entrarALaDemo(page)

    for (const method of ['post', 'put', 'patch', 'delete'] as const) {
      const res = await page.request[method]('/api/admin/clients', {
        data: { name: 'intruso' },
        maxRedirects: 0,
        failOnStatusCode: false,
      })
      expect(res.status(), `${method.toUpperCase()} debería ser 403`).toBe(403)
    }
  })

  test('los reveladores de credenciales están vetados (y son GET)', async ({ page }) => {
    await entrarALaDemo(page)

    for (const path of ['/api/admin/services/1/secrets', '/api/admin/projects/1/envvars']) {
      const res = await page.request.get(path, { maxRedirects: 0, failOnStatusCode: false })
      expect(res.status(), `${path} debería ser 403`).toBe(403)
    }
  })

  test('backup, passkeys, sesiones y chaos quedan fuera', async ({ page }) => {
    await entrarALaDemo(page)

    for (const path of ['/admin/backup', '/admin/passkeys', '/admin/sessions', '/api/admin/lab/chaos']) {
      const res = await page.request.get(path, { maxRedirects: 0, failOnStatusCode: false })
      expect(res.status(), `${path} debería ser 403`).toBe(403)
    }
  })

  // Lo que no sale de Turso no lo aísla la base de demo: las presentaciones en
  // vivo viven en Redis y los repos salen de GitHub con el token real.
  test('las presentaciones en vivo y los repos quedan fuera', async ({ page }) => {
    await entrarALaDemo(page)

    for (const path of [
      '/remote/0123456789abcdef0123456789abcdef',
      '/api/admin/present/sessions',
      '/admin/presentaciones/1/lanzar',
      '/admin/repos',
      '/api/admin/github/repos',
    ]) {
      const res = await page.request.get(path, { maxRedirects: 0, failOnStatusCode: false })
      expect(res.status(), `${path} debería ser 403`).toBe(403)
    }

    // La biblioteca de decks sí se ve: es Turso, y en demo no consulta Redis.
    const biblioteca = await page.request.get('/admin/presentaciones', { maxRedirects: 0, failOnStatusCode: false })
    expect(biblioteca.status()).toBe(200)
  })

  // El panel de seguridad separa amenazas y auditoría con consultas propias
  // (lib/security/audit.ts); que cargue contra una base migrada de verdad es
  // lo que demuestra que esas consultas son válidas.
  test('el panel de seguridad carga con su sección de auditoría', async ({ page }) => {
    await entrarALaDemo(page)

    const seguridad = await page.request.get('/admin/security', { maxRedirects: 0, failOnStatusCode: false })
    expect(seguridad.status()).toBe(200)
    expect(await seguridad.text()).toContain('Auditoría del panel')
  })
})
