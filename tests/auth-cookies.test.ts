import { describe, expect, it } from 'vitest'
// Se importa la clase real por ruta de archivo (Astro no la exporta): lo que
// importa aquí es la cabecera que sale hacia el navegador, no una llamada simulada.
import { AstroCookies } from '../node_modules/astro/dist/core/cookies/cookies.js'
import { AUTH_COOKIES, borrarCookiesDeAuth } from '../src/lib/auth-cookies'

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
