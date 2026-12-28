import { decode, encode } from '@auth/core/jwt'
import { afterEach, describe, expect, it, vi } from 'vitest'
// Se importa la clase real por ruta de archivo (Astro no la exporta): lo que
// importa aquí es la cabecera que sale hacia el navegador, no una llamada simulada.
import { AstroCookies } from '../node_modules/astro/dist/core/cookies/cookies.js'
import { SESION_ADMIN_DIAS } from '../src/lib/auth'
import { AUTH_COOKIES, borrarCookiesDeAuth, renovarCookieDeAuth } from '../src/lib/auth-cookies'

function cabeceras(): string[] {
  // El segundo argumento es el logger interno, que aquí nunca se llega a usar.
  const cookies = new AstroCookies(new Request('https://codebymike.net/admin'), undefined as never)
  borrarCookiesDeAuth(cookies)
  return [...cookies.headers()]
}

describe('borrarCookiesDeAuth', () => {
  it('vence las dos cookies de sesión en toda la ruta', () => {
    const salida = cabeceras()
    expect(salida).toHaveLength(AUTH_COOKIES.length)
    for (const cabecera of salida) {
      expect(cabecera).toContain('Expires=Thu, 01 Jan 1970')
      expect(cabecera).toContain('Path=/')
    }
  })

  it('el borrado de __Secure- lleva Secure: sin él el navegador lo descarta', () => {
    const segura = cabeceras().find((c) => c.startsWith('__Secure-'))
    expect(segura).toMatch(/;\s*Secure/)
  })
})

describe('renovarCookieDeAuth', () => {
  const NOMBRE = '__Secure-authjs.session-token'
  const SECRETO = 'secreto-de-prueba-0123456789-0123456789'
  const DIA = 24 * 60 * 60
  const datos = { login: 'mikerb95', sid: 'sid-celular', authTime: 1 }
  afterEach(() => vi.useRealTimers())

  /** Lo que el navegador recibe al usar el panel con una cookie firmada hace `dias`. */
  async function usarPanel(dias: number, secreto = SECRETO): Promise<string[]> {
    const ahora = Date.now()
    vi.useFakeTimers({ toFake: ['Date'], now: ahora - dias * DIA * 1000 })
    const token = await encode({ token: datos, secret: secreto, salt: NOMBRE })
    vi.setSystemTime(ahora)
    const request = new Request('https://codebymike.net/admin', { headers: { cookie: `${NOMBRE}=${token}` } })
    const cookies = new AstroCookies(request, undefined as never)
    await renovarCookieDeAuth(request, cookies, SECRETO)
    return [...cookies.headers()]
  }

  it('usar el panel vuelve a dar el plazo completo, y es la misma sesión', async () => {
    const [cabecera, ...resto] = await usarPanel(SESION_ADMIN_DIAS - 1)
    expect(resto).toHaveLength(0)
    expect(cabecera).toContain(`Max-Age=${SESION_ADMIN_DIAS * DIA}`)
    for (const atributo of ['Path=/', 'HttpOnly', 'Secure', 'SameSite=Lax']) expect(cabecera).toContain(atributo)

    const token = cabecera.slice(NOMBRE.length + 1, cabecera.indexOf(';'))
    const nueva = await decode({ token, secret: SECRETO, salt: NOMBRE })
    expect(nueva).toMatchObject(datos)
    expect(nueva!.exp! - Date.now() / 1000).toBeGreaterThan((SESION_ADMIN_DIAS - 1) * DIA)
  })

  it('una vez al día basta', async () => {
    expect(await usarPanel(0)).toEqual([])
  })

  it('no resucita una cookie vencida ni firma una ajena', async () => {
    expect(await usarPanel(SESION_ADMIN_DIAS + 1)).toEqual([])
    expect(await usarPanel(2, 'otro-secreto-0123456789-0123456789-01')).toEqual([])
  })
})
