import { createClient } from '@libsql/client'
import { E2E } from '../playwright.config'
import { expect, test } from './fixtures'

// RF-614 de punta a punta: el middleware real, contra la base desechable de los
// e2e. Lo que se prueba aquí y no en Vitest es el cableado: que el primer
// intento ya devuelva la página de bloqueo, que la IP quede fuera de TODO el
// sitio salvo el login, que una segunda ruta suba el bloqueo a una semana, y
// que mis IPs y lo pedido por otra página no se bloqueen nunca.
//
// Rutas de ataque sin punto inicial (nada de /.env): el dev server de Vite
// responde 403 a los dotfiles antes de que llegue el middleware.

const db = createClient({ url: E2E.mainDbUrl })
const ip = (n: number) => ({ 'x-forwarded-for': `198.18.${Math.floor(Math.random() * 250)}.${n}` })

async function duracionDias(cabecera: Record<string, string>): Promise<number | null> {
  const { rows } = await db.execute({
    sql: 'SELECT expires_at - created_at AS s FROM blocked_ips WHERE ip = ?',
    args: [cabecera['x-forwarded-for']!],
  })
  // Redondeado: la segunda ruta llega un segundo después de crear la fila.
  return rows[0] ? Math.round((Number(rows[0].s) / 86_400) * 100) / 100 : null
}

test.describe.configure({ mode: 'serial' })

test.beforeAll(async () => {
  // Solo en archivo: sqld (E2E_DB_MODE=server) no acepta este PRAGMA ni lo necesita.
  if (E2E.mainDbUrl.startsWith('file:')) await db.execute('PRAGMA busy_timeout = 5000')
})

test.describe('bloqueo inmediato por ataque', () => {
  test('una IP desde la que usé el panel nunca se bloquea', async ({ request }) => {
    const mia = ip(10)
    const ahora = Math.floor(Date.now() / 1000)
    await db.execute({
      sql: 'INSERT INTO admin_sessions (id, login, ip, first_seen, last_seen, revoked_at) VALUES (?, ?, ?, ?, ?, ?)',
      // Revocada por inactividad hace días: antes eso la dejaba sin protección.
      args: [`e2e-${Date.now()}`, 'nadie-e2e', mia['x-forwarded-for']!, ahora - 86_400 * 5, ahora - 86_400 * 3, ahora - 86_400 * 2],
    })
    const r = await request.get('/wp-admin/install.php', { headers: mia })
    expect(r.status()).not.toBe(403)
    expect(await duracionDias(mia)).toBeNull()
    expect((await request.get('/', { headers: mia })).status()).toBe(200)
  })

  test('el primer intento bloquea 24 h y el atacante lo ve', async ({ request }) => {
    const atacante = ip(20)
    const r = await request.get('/wp-admin/install.php', { headers: { ...atacante, accept: 'text/html' } })
    expect(r.status()).toBe(403)
    const html = await r.text()
    expect(html).toContain('Acceso bloqueado')
    expect(html).toContain('bloqueada automáticamente hasta')
    expect(r.headers()['cache-control']).toBe('no-store')
    expect(await duracionDias(atacante)).toBe(1)

    // Fuera de todas las páginas dinámicas (las estáticas las sirve el CDN
    // sin pasar por el middleware: contenido público, no se puede vetar ahí)...
    expect((await request.get('/', { headers: atacante })).status()).toBe(403)
    expect((await request.get('/status', { headers: atacante })).status()).toBe(403)
    expect((await request.get('/portal/login', { headers: atacante })).status()).toBe(403)
    // ...salvo el login (por si alguna vez soy yo) y el chequeo de salud de CI.
    expect((await request.get('/login', { headers: atacante })).status()).toBe(200)
    expect((await request.get('/api/health', { headers: atacante })).status()).not.toBe(403)
  })

  test('una segunda ruta distinta sube el bloqueo a una semana', async ({ request }) => {
    const atacante = ip(30)
    expect((await request.get('/wp-json/wp/v2/users', { headers: atacante })).status()).toBe(403)
    expect(await duracionDias(atacante)).toBe(1)
    expect((await request.get('/xmlrpc.php', { headers: atacante })).status()).toBe(403)
    expect(await duracionDias(atacante)).toBe(7)
  })

  // El caso `cross-site` (otra web incrusta la ruta) es el mismo camino del
  // código, pero aquí no se puede probar: el dev server de Vite corta él mismo
  // las peticiones cross-site sin CORS ("Cross-origin request blocked") antes
  // del middleware. Lo cubre tests/security-bloqueo-politica.test.ts.
  test('un enlace roto de mi propio sitio se rechaza sin bloquear al visitante', async ({ request }) => {
    const visitante = ip(40)
    const r = await request.get('/wp-login.php', {
      headers: { ...visitante, 'sec-fetch-site': 'same-origin', 'sec-fetch-mode': 'no-cors', 'sec-fetch-dest': 'image' },
    })
    expect(r.status()).toBe(403)
    expect(await r.text()).toContain('Solicitud rechazada')
    expect(await duracionDias(visitante)).toBeNull()
    expect((await request.get('/', { headers: visitante })).status()).toBe(200)
  })

  test('imitar las cabeceras de Chrome ya no esquiva el bloqueo', async ({ request }) => {
    const escaner = ip(50)
    const r = await request.get('/wp-login.php', {
      headers: { ...escaner, 'sec-fetch-mode': 'navigate', 'sec-fetch-site': 'none', 'user-agent': 'Mozilla/5.0 Chrome/150' },
    })
    expect(r.status()).toBe(403)
    expect(await duracionDias(escaner)).toBe(1)
  })

  test('un enlace viejo a un .php se registra, pero no le cierra el sitio a nadie', async ({ request }) => {
    const cliente = ip(60)
    const r = await request.get('/contacto.php', { headers: cliente })
    expect(r.status()).toBe(404)
    expect(await duracionDias(cliente)).toBeNull()
    expect((await request.get('/', { headers: cliente })).status()).toBe(200)
    await expect
      .poll(async () => {
        const { rows } = await db.execute({
          sql: `SELECT severity FROM security_events WHERE ip = ? AND path = '/contacto.php'`,
          args: [cliente['x-forwarded-for']!],
        })
        return rows[0]?.severity
      })
      .toBe('low')
  })

  test('en IPv6, estrenar dirección dentro de la misma red no esquiva el bloqueo', async ({ request }) => {
    const red = `2001:db8:${Math.floor(Math.random() * 65_535).toString(16)}:7`
    const desde = (n: number) => ({ 'x-forwarded-for': `${red}::${n}` })
    expect((await request.get('/vendor/phpunit/phpunit/src/Util/PHP/eval-stdin.php', { headers: desde(1) })).status()).toBe(403)
    expect((await request.get('/', { headers: desde(2) })).status()).toBe(403)
    const otra = { 'x-forwarded-for': `${red.replace(/7$/, '8')}::1` }
    expect((await request.get('/', { headers: otra })).status()).toBe(200)
  })
})
