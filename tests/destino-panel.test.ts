import { describe, expect, it } from 'vitest'
import { destinoPanel, entrarHacia, urlDeLogin } from '../src/lib/destino-panel'

describe('destinoPanel', () => {
  it('conserva la sección, la consulta y el ancla', () => {
    for (const r of ['/admin/asesor/12', '/admin/aprendizaje?track=dotnet', '/admin/lab/security#vigia', '/cobrar', '/remote/abc']) {
      expect(destinoPanel(r), r).toBe(r)
    }
  })

  it('todo lo que no es del panel cae en /admin', () => {
    const malos = [null, undefined, '', 'https://otro.com/admin', '//otro.com/admin', '/\\otro.com/admin', '/admin/../login', '/administrador', '/api/admin/backup', 'javascript:alert(1)']
    for (const r of malos) expect(destinoPanel(r), String(r)).toBe('/admin')
  })
})

describe('el camino de vuelta', () => {
  it('lleva la sección dentro del callbackUrl', () => {
    const login = new URL(urlDeLogin(entrarHacia('/admin/aprendizaje?track=dotnet')), 'https://codebymike.net')
    const entrar = new URL(login.searchParams.get('callbackUrl')!, login)
    expect(entrar.pathname).toBe('/entrar')
    expect(entrar.searchParams.get('next')).toBe('/admin/aprendizaje?track=dotnet')
  })

  it('el inicio del panel no añade nada', () => {
    expect(urlDeLogin(entrarHacia('/admin'))).toBe('/login?callbackUrl=%2Fentrar')
  })
})
