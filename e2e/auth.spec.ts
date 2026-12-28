import { encode } from '@auth/core/jwt'
import type { BrowserContext, Page } from '@playwright/test'
import { randomUUID } from 'node:crypto'
import { mock } from 'node:test'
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

  async function abrirSesion(context: BrowserContext, { haceDias = 0 } = {}) {
    const login = 'nadie-e2e'
    const sid = `e2e-aviso-${randomUUID()}`
    // `encode` fecha el JWT con el reloj: para una sesión de hace días se atrasa.
    mock.timers.enable({ apis: ['Date'], now: Date.now() - haceDias * 86_400_000 })
    const token = await encode({
      token: { name: login, sub: sid, login, sid, authTime: Date.now() },
      secret: E2E.authSecret,
      salt: COOKIE,
    }).finally(() => mock.timers.reset())
    await context.setExtraHTTPHeaders(ipDePrueba())
    await context.addCookies([{ name: COOKIE, value: token, url: E2E.baseURL, httpOnly: true }])
    return sid
  }

  // Se mide la caja y no con `toBeInViewport`: ese espera un frame, y el panel no
  // los produce en headless sin GPU, así que se cuelga hasta agotar el tiempo.
  const quedaALaVista = (page: Page) =>
    expect(async () => {
      const arriba = await page.evaluate(() => document.querySelector(':target')!.getBoundingClientRect().top)
      expect(arriba).toBeGreaterThanOrEqual(0)
      expect(arriba).toBeLessThan(page.viewportSize()!.height)
    }).toPass({ timeout: 15_000 })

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

  // El recorrido completo. GitHub no existe en las pruebas: se mira a dónde le
  // piden volver y se deja la sesión abierta, que es lo que hace su callback.
  test('del aviso al login y de vuelta a su sección, con ancla', async ({ page }) => {
    const AVISO = '/admin/settings#acceso-cotiza'
    await page.context().setExtraHTTPHeaders(ipDePrueba())
    await page.goto(AVISO)
    await expect(page).toHaveURL(/\/login\?callbackUrl=/)

    await page.route('**/api/auth/signin/github*', (route) => route.abort())
    const salida = page.waitForRequest('**/api/auth/signin/github*')
    await page.getByRole('button', { name: 'Continuar con GitHub' }).click()
    const vuelta = new URLSearchParams((await salida).postData() ?? '').get('callbackUrl')

    await abrirSesion(page.context())
    await page.goto(vuelta!)
    await expect(page).toHaveURL(AVISO, { timeout: 15_000 })
    await quedaALaVista(page)
  })

  test('con la sesión abierta, /login no la vuelve a pedir', async ({ page }) => {
    await abrirSesion(page.context())
    await page.goto('/login')
    await expect(page).toHaveURL('/admin')
    await page.goto(LOGIN)
    await expect(page).toHaveURL(SECCION)
    // Ese salto depende de quién pregunta: en una caché mandaría al panel a
    // cualquiera.
    const salto = await page.request.get('/login', { maxRedirects: 0 })
    expect(salto.status()).toBe(302)
    expect(salto.headers()['cache-control']).toContain('no-store')
    // La puerta del portal de clientes sigue siendo alcanzable.
    await page.goto('/login?como=cliente')
    await expect(page.getByLabel('Correo electrónico')).toBeVisible()
  })

  test('registrar una llave vuelve a pedir la entrada, aunque la sesión siga abierta', async ({ page }) => {
    await abrirSesion(page.context(), { haceDias: 1 })
    page.on('dialog', (d) => d.accept())
    await page.goto('/admin/passkeys')
    await page.getByRole('button', { name: 'Añadir llave' }).click({ force: true })
    await expect(page).toHaveURL('/login?reauth=1&callbackUrl=%2Fadmin%2Fpasskeys')
    await expect(page.getByRole('button', { name: 'Continuar con GitHub' })).toBeVisible()
  })

  test('usar el panel le renueva el plazo a la cookie', async ({ page }) => {
    await abrirSesion(page.context(), { haceDias: 29 })
    await page.goto(SECCION)
    await expect(page).toHaveURL(SECCION)
    const cookie = (await page.context().cookies()).find((c) => c.name === COOKIE)
    const diasRestantes = (cookie!.expires - Date.now() / 1000) / 86_400
    expect(diasRestantes).toBeGreaterThan(29)
  })

  test('las secciones a las que apuntan los avisos existen y quedan a la vista', async ({ page }) => {
    await abrirSesion(page.context())
    for (const destino of [
      '/admin/lab/payments-lab#payments',
      '/admin/portal/facturas#factura-1',
      '/admin/clients#cliente-1',
    ]) {
      await page.goto(destino)
      await quedaALaVista(page)
    }
  })

  test('el aviso de un encargo de Cotiza conserva el encargo en su propia puerta', async ({ page }) => {
    await page.context().setExtraHTTPHeaders(ipDePrueba())
    await page.goto('/admin/cotiza/7')
    await expect(page).toHaveURL('/cotiza/entrar?next=%2Fadmin%2Fcotiza%2F7')
    await expect(page.getByRole('link', { name: 'Entrar con GitHub' })).toHaveAttribute(
      'href',
      '/login?callbackUrl=%2Fadmin%2Fcotiza%2F7'
    )
    // El PIN no abre nada fuera de Cotiza: cualquier otro destino se descarta.
    await page.goto('/cotiza/entrar?next=%2Fadmin%2Fclients')
    await expect(page.getByRole('link', { name: 'Entrar con GitHub' })).toHaveAttribute(
      'href',
      '/login?callbackUrl=%2Fadmin%2Fcotiza'
    )
  })

  test('una sesión cerrada desde otro equipo cae en el login, sin bucle', async ({ page, browser }) => {
    const celular = page.context()
    const sid = await abrirSesion(celular)
    await page.goto(SECCION)
    await expect(page).toHaveURL(SECCION)

    const equipo = await browser.newContext({ baseURL: E2E.baseURL })
    await abrirSesion(equipo)
    const dispositivos = await equipo.newPage()
    await dispositivos.goto('/admin/sessions')
    const fila = dispositivos.locator(`.session-row[data-id="${sid}"]`)
    // `force`: el panel no produce frames en headless y el clic normal espera uno.
    await fila.getByRole('button', { name: 'Cerrar' }).click({ force: true })
    await expect(fila).toHaveCount(0)
    await equipo.close()

    // El celular aún tiene su cookie, que se puede leer: /login no puede darla
    // por buena, porque el panel la va a rechazar.
    const login = await page.request.get('/login', { maxRedirects: 0 })
    expect(login.status()).toBe(200)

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
