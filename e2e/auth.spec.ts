import { encode } from '@auth/core/jwt'
import type { BrowserContext } from '@playwright/test'
import { randomUUID } from 'node:crypto'
import { expect, ipDePrueba, test } from './fixtures'
import { E2E } from '../playwright.config'

// El gate de /admin. Si algo de esto se pone verde por accidente, el panel
// quedó abierto: son los tests que más importa que fallen ruidosamente.

test.describe('gate del panel', () => {
  test('/admin sin sesión redirige al login', async ({ page }) => {
    const res = await page.goto('/admin')
    expect(res?.status()).toBe(200) // 200 del /login final, tras el redirect
    await expect(page).toHaveURL(/\/login\?callbackUrl=/)
  })

  test('las subpáginas del panel también están cerradas', async ({ page }) => {
    for (const path of ['/admin/costs', '/admin/clients', '/admin/security', '/admin/backup']) {
      await page.goto(path)
      await expect(page, path).toHaveURL(/\/login/)
    }
  })

  test('las APIs del panel no responden a anónimos', async ({ request }) => {
    for (const path of ['/api/admin/clients', '/api/admin/costs', '/api/admin/backup']) {
      const res = await request.get(path, { maxRedirects: 0 })
      expect([302, 403], `${path} → ${res.status()}`).toContain(res.status())
    }
  })

  test('escribir en las APIs del panel tampoco', async ({ request }) => {
    const res = await request.post('/api/admin/clients', {
      data: { name: 'intruso' },
      maxRedirects: 0,
    })
    expect([302, 403]).toContain(res.status())
  })

  test('el deck privado no es público', async ({ page }) => {
    // Con barra final también: Astro sirve las dos formas, y el guard exacto
    // del middleware solo reconocía una. La otra servía el deck a cualquiera.
    for (const path of ['/docs/presentacion', '/docs/presentacion/']) {
      await page.goto(path)
      await expect(page, path).toHaveURL(/\/login/)
    }
  })

  // Las rutas de GitHub que usa /admin/repos vivieron en /api/github/, fuera
  // del gate: el GET listaba los repos privados del token y el POST dejaba a
  // cualquiera crear proyectos o cambiar su visibilidad.
  test('las rutas de GitHub del panel están cerradas', async ({ request }) => {
    const lista = await request.get('/api/admin/github/repos', { maxRedirects: 0 })
    expect([302, 403]).toContain(lista.status())

    const toggle = await request.post('/api/admin/github/toggle', {
      data: { slug: 'intruso', visible: true },
      maxRedirects: 0,
    })
    expect([302, 403]).toContain(toggle.status())

    // Y las rutas viejas ya no existen: nada quedó escuchando fuera del gate.
    expect((await request.get('/api/github/repos', { maxRedirects: 0 })).status()).toBe(404)
    expect((await request.post('/api/github/toggle', { data: {}, maxRedirects: 0 })).status()).toBe(404)
  })

  // Dos sistemas distintos comparten vecindario en la raíz: `/remote` a secas
  // es el mando de `/final.html`, público a propósito, y `/remote/<sessionId>`
  // es el control de las presentaciones con deck, que mueve lo que ve el
  // público y es panel. El middleware los separa por ruta exacta; si esta
  // separación se rompe, se rompe hacia el lado peligroso sin hacer ruido.
  test('el control de presentaciones sigue cerrado aunque /remote esté abierto', async ({
    page,
  }) => {
    for (const path of ['/remote/abc123', '/remote/abc123/', '/remote/x/y']) {
      await page.goto(path)
      await expect(page, path).toHaveURL(/\/login/)
    }
  })

  // El challenge del login con llave venía de una cookie que escribe el
  // cliente, y el servidor aceptaba el que trajera: con un challenge inventado
  // el request pasaba de largo hasta buscar la llave. Ahora tiene que morir
  // en el challenge, que solo vale si lo emitió el servidor.
  test('el login con llave no acepta un challenge inventado por el cliente', async ({ request }) => {
    // Con `Origin`, como lo manda el navegador: sin él, el checkOrigin de Astro
    // rechaza cualquier POST sin cuerpo antes de llegar al endpoint.
    const opciones = await request.post('/api/auth/webauthn/options', {
      headers: { origin: new URL(E2E.baseURL).origin },
    })
    expect(opciones.status()).toBe(200)

    const cookie = JSON.stringify({ challenge: 'inventado-por-el-cliente', login: '', kind: 'auth' })
    const res = await request.post('/api/auth/webauthn/verify', {
      headers: { cookie: `wan_challenge=${encodeURIComponent(cookie)}` },
      data: { id: 'llave-x', rawId: 'llave-x', type: 'public-key', response: {} },
    })
    expect(res.status()).toBe(400)
    expect((await res.json()).error).toMatch(/challenge/)
  })

  test('el mando de la presentación sí es público', async ({ page }) => {
    for (const path of ['/remote', '/remote/']) {
      const res = await page.goto(path)
      expect(res?.status(), path).toBe(200)
      await expect(page, path).toHaveURL(/\/remote\/?$/)
    }
  })
})

// Lo que pasa al tocar un aviso de ntfy en el celular: abre una sección concreta
// del panel, con la sesión viva, sin sesión o con una ya cerrada.
test.describe('volver a la sección del aviso', () => {
  const COOKIE = 'authjs.session-token'
  const SECCION = '/admin/messages?desde=aviso'
  const LOGIN = `/login?callbackUrl=${encodeURIComponent(`/entrar?next=${encodeURIComponent(SECCION)}`)}`

  async function abrirSesion(context: BrowserContext) {
    const login = 'nadie-e2e'
    const sid = `e2e-aviso-${randomUUID()}`
    const token = await encode({
      token: { name: login, sub: sid, login, sid, authTime: Date.now() },
      secret: E2E.authSecret,
      salt: COOKIE,
    })
    await context.setExtraHTTPHeaders(ipDePrueba())
    await context.addCookies([{ name: COOKIE, value: token, url: E2E.baseURL, httpOnly: true }])
    return sid
  }

  test('sin sesión va al login, que recuerda la sección', async ({ page }) => {
    await page.context().setExtraHTTPHeaders(ipDePrueba())
    await page.goto(SECCION)
    await expect(page).toHaveURL(LOGIN)
  })

  test('recién autenticado, /entrar termina en la sección', async ({ page }) => {
    await abrirSesion(page.context())
    await page.goto(`/entrar?next=${encodeURIComponent(SECCION)}`)
    await expect(page).toHaveURL(SECCION, { timeout: 15_000 })
  })

  test('/entrar no lleva a otro sitio', async ({ page }) => {
    await abrirSesion(page.context())
    await page.goto(`/entrar?next=${encodeURIComponent('https://example.com/admin')}`)
    await expect(page).toHaveURL('/admin', { timeout: 15_000 })
  })

  test('una sesión cerrada desde otro equipo cae en el login, sin bucle', async ({ page, browser }) => {
    const celular = page.context()
    const sid = await abrirSesion(celular)
    await page.goto(SECCION)
    await expect(page).toHaveURL(SECCION)

    const equipo = await browser.newContext({ baseURL: E2E.baseURL })
    await abrirSesion(equipo)
    const res = await equipo.request.post('/api/admin/sessions', { data: { id: sid } })
    expect(res.status()).toBe(200)
    await equipo.close()

    await page.goto(SECCION)
    await expect(page).toHaveURL(LOGIN)
    expect((await celular.cookies()).map((c) => c.name)).not.toContain(COOKIE)
  })
})

// /login es la puerta de los dos mundos: clientes (portal) y admin (panel).
// Lo que no puede pasar es que un cliente aterrice en la pestaña de GitHub, o
// que un rebote del panel le ofrezca a quien iba a /admin el formulario del
// cliente.
test.describe('login · pestañas', () => {
  test('sin contexto abre en Cliente', async ({ page }) => {
    await page.goto('/login')
    await expect(page.getByRole('tab', { name: 'Cliente' })).toHaveAttribute('aria-selected', 'true')
    await expect(page.getByLabel('Correo electrónico')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Continuar con GitHub' })).toBeHidden()
  })

  test('el rebote del panel abre en Admin', async ({ page }) => {
    await page.goto('/admin')
    await expect(page).toHaveURL(/\/login\?callbackUrl=/)
    await expect(page.getByRole('tab', { name: 'Admin' })).toHaveAttribute('aria-selected', 'true')
    await expect(page.getByRole('button', { name: 'Continuar con GitHub' })).toBeVisible()
    await expect(page.getByLabel('Correo electrónico')).toBeHidden()
  })

  test('recuerda la pestaña elegida a mano', async ({ page }) => {
    await page.goto('/login')
    await page.getByRole('tab', { name: 'Admin' }).click()
    await expect(page.getByRole('button', { name: 'Continuar con GitHub' })).toBeVisible()

    await page.reload()
    await expect(page.getByRole('tab', { name: 'Admin' })).toHaveAttribute('aria-selected', 'true')
    await expect(page.getByLabel('Correo electrónico')).toBeHidden()
  })

  test('las flechas cambian de pestaña', async ({ page }) => {
    await page.goto('/login')
    await page.getByRole('tab', { name: 'Cliente' }).focus()
    await page.keyboard.press('ArrowRight')
    await expect(page.getByRole('tab', { name: 'Admin' })).toBeFocused()
    await expect(page.getByRole('button', { name: 'Continuar con GitHub' })).toBeVisible()
  })

  test('el formulario del cliente habla con el endpoint del portal', async ({ page }) => {
    await page.goto('/login')
    await page.getByLabel('Correo electrónico').fill('nadie@ejemplo.com')
    await page.getByLabel('Contraseña', { exact: true }).fill('no-es-la-clave')
    const respuesta = page.waitForResponse('**/api/portal/login')
    await page.getByRole('button', { name: 'Entrar', exact: true }).click()
    expect((await respuesta).status()).toBe(401)
    await expect(page.getByRole('alert')).toBeVisible()
    await expect(page).toHaveURL(/\/login$/)
  })
})
