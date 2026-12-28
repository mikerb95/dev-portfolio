import { describe, expect, it } from 'vitest'
import { conAncla, destinoDeLogin, destinoPanel, entrarHacia, urlDeLogin } from '../src/lib/destino-panel'

describe('destinoPanel', () => {
  it('conserva la sección, la consulta y el ancla', () => {
    for (const r of ['/admin/asesor/12', '/admin/aprendizaje?track=dotnet', '/admin/lab/security#vigia', '/cobrar', '/remote/abc', '/docs/presentacion']) {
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

  it('/login sabe a qué sección iba, y solo si es del panel', () => {
    expect(destinoDeLogin(entrarHacia('/admin/aprendizaje?track=dotnet'))).toBe('/admin/aprendizaje?track=dotnet')
    expect(destinoDeLogin('/admin/cotiza/7')).toBe('/admin/cotiza/7')
    for (const malo of ['/entrar', '/entrar?next=https%3A%2F%2Fotro.com', 'https://otro.com/admin', '//otro.com']) {
      expect(destinoDeLogin(malo), malo).toBe('/admin')
    }
  })

  it('el ancla del aviso vuelve a su sección', () => {
    const vuelta = conAncla(entrarHacia('/admin/lab/security'), '#vigia')
    expect(destinoDeLogin(vuelta)).toBe('/admin/lab/security#vigia')
    // Sin ancla, o si el destino no pasa por /entrar, queda como estaba.
    expect(conAncla(entrarHacia('/admin/semana'), '')).toBe(entrarHacia('/admin/semana'))
    expect(conAncla('/docs/presentacion', '#3')).toBe('/docs/presentacion')
  })
})
