import { describe, it, expect, vi } from 'vitest'
import {
  TTL_PRIMERA_RUTA_SEC,
  TTL_SEGUNDA_RUTA_SEC,
  claveDeRed,
  diceSerBuscador,
  esRutaDeEntrada,
  esRutaDeMaquina,
  mismaRed,
  pedidaPorOtraPagina,
  resolverAcceso,
  respuestaDeBloqueo,
  ttlPorRutas,
  type ContextoAcceso,
} from '../src/lib/security/bloqueo-politica'

// RF-614: bloqueo inmediato por ataque. Lo que más importa aquí es la lista de
// casos en los que NO se bloquea, porque cada uno es un modo de dejarme fuera
// de mi propio sitio o de castigar a un inocente.

describe('ttlPorRutas', () => {
  it('primera ruta: 24 h', () => {
    expect(ttlPorRutas([], '/wp-login.php')).toBe(TTL_PRIMERA_RUTA_SEC)
    expect(TTL_PRIMERA_RUTA_SEC).toBe(86_400)
  })
  it('la misma ruta registrada en paralelo sigue siendo la primera', () => {
    expect(ttlPorRutas(['/wp-login.php'], '/wp-login.php')).toBe(TTL_PRIMERA_RUTA_SEC)
  })
  it('una segunda ruta distinta: una semana', () => {
    expect(ttlPorRutas(['/wp-login.php'], '/.env')).toBe(TTL_SEGUNDA_RUTA_SEC)
    expect(TTL_SEGUNDA_RUTA_SEC).toBe(604_800)
  })
})

describe('pedidaPorOtraPagina', () => {
  const h = (site?: string) => new Headers(site ? { 'sec-fetch-site': site, 'sec-fetch-mode': 'no-cors' } : {})
  it('otra web o mi propio sitio: sí', () => {
    expect(pedidaPorOtraPagina(h('cross-site'))).toBe(true)
    expect(pedidaPorOtraPagina(h('same-origin'))).toBe(true)
    expect(pedidaPorOtraPagina(h('same-site'))).toBe(true)
  })
  it('URL tecleada o escáner sin cabecera: no (es deliberado)', () => {
    expect(pedidaPorOtraPagina(h('none'))).toBe(false)
    expect(pedidaPorOtraPagina(h())).toBe(false)
    // Imitar a Chrome con Sec-Fetch-Mode ya no basta para esquivar el bloqueo.
    expect(pedidaPorOtraPagina(new Headers({ 'sec-fetch-mode': 'navigate' }))).toBe(false)
  })
})

describe('mismaRed', () => {
  it('IPv4: solo la misma dirección', () => {
    expect(mismaRed('190.1.2.3', '190.1.2.3')).toBe(true)
    expect(mismaRed('190.1.2.3', '190.1.2.4')).toBe(false)
  })
  it('IPv6: la misma red /64 aunque rote la dirección', () => {
    expect(mismaRed('2800:e2:1a80:1234:aaaa:bbbb:cccc:dddd', '2800:e2:1a80:1234::1')).toBe(true)
    expect(mismaRed('2800:00e2:1a80:1234::1', '2800:e2:1a80:1234:ffff::')).toBe(true)
    expect(mismaRed('2800:e2:1a80:1234::1', '2800:e2:1a80:1235::1')).toBe(false)
  })
  it('IPv4 mapeada en IPv6 equivale a la IPv4', () => {
    expect(mismaRed('::ffff:190.1.2.3', '190.1.2.3')).toBe(true)
  })
  it('vacíos y basura: nunca', () => {
    expect(mismaRed(null, '1.1.1.1')).toBe(false)
    expect(mismaRed('x:y', 'x:z')).toBe(false)
    expect(mismaRed('1.1.1.1', '::1')).toBe(false)
  })
})

describe('claveDeRed', () => {
  it('IPv4: la dirección, también si llega mapeada en IPv6', () => {
    expect(claveDeRed('190.1.2.3')).toBe('190.1.2.3')
    expect(claveDeRed('::ffff:190.1.2.3')).toBe('190.1.2.3')
  })
  it('IPv6: el /64, se escriba como se escriba', () => {
    for (const ip of ['2800:e2:0:1234::1', '2800:00e2:0000:1234:aaaa:bbbb:cccc:dddd', '2800:E2:0:1234::']) {
      expect(claveDeRed(ip)).toBe('2800:e2:0:1234::/64')
    }
    expect(claveDeRed('2800:e2::1')).toBe('2800:e2:0:0::/64')
  })
  it('aplicarla dos veces da lo mismo', () => {
    expect(claveDeRed(claveDeRed('2800:e2:0:1234::1'))).toBe('2800:e2:0:1234::/64')
  })
  it('lo que no es una IP vuelve igual', () => {
    expect(claveDeRed('unknown')).toBe('unknown')
    expect(claveDeRed('64:ff9b::1.2.3.4')).toBe('64:ff9b::1.2.3.4')
  })
})

describe('rutas', () => {
  it('el login sigue abierto para una IP bloqueada', () => {
    for (const r of ['/login', '/entrar', '/api/auth/callback/github', '/api/auth/webauthn/options']) {
      expect(esRutaDeEntrada(r)).toBe(true)
    }
    expect(esRutaDeEntrada('/admin')).toBe(false)
  })
  it('los endpoints de máquina pasan la blocklist', () => {
    for (const r of ['/api/cron/uptime-check', '/api/health', '/api/lab/ingest', '/api/computo/ingest', '/api/payments/webhook']) {
      expect(esRutaDeMaquina(r)).toBe(true)
    }
    expect(esRutaDeMaquina('/api/admin/security')).toBe(false)
    expect(esRutaDeMaquina('/')).toBe(false)
  })
  it('detecta quién dice ser buscador', () => {
    expect(diceSerBuscador('Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)')).toBe(true)
    expect(diceSerBuscador('Mozilla/5.0 (compatible; bingbot/2.0)')).toBe(true)
    expect(diceSerBuscador('Mozilla/5.0 Chrome/150')).toBe(false)
    expect(diceSerBuscador(null)).toBe(false)
  })
})

const HASTA = new Date('2030-01-01T00:00:00Z')

function ctx(over: Partial<ContextoAcceso> = {}): ContextoAcceso & { bloquear: ReturnType<typeof vi.fn> } {
  const bloquear = vi.fn(async () => HASTA)
  return {
    ip: '203.0.113.7',
    canonicalPath: '/wp-login.php',
    amenaza: true,
    vigente: null,
    headers: new Headers({ 'user-agent': 'python-requests/2.31' }),
    maquinaAutenticada: () => false,
    sesionAdmin: async () => false,
    ipPropia: async () => false,
    buscador: async () => 'falso',
    bloquear,
    ...over,
  } as ContextoAcceso & { bloquear: ReturnType<typeof vi.fn> }
}

describe('resolverAcceso', () => {
  it('tráfico normal sin bloqueo: pasa sin consultar nada', async () => {
    const sesion = vi.fn(async () => false)
    expect(await resolverAcceso(ctx({ amenaza: false, sesionAdmin: sesion }))).toEqual({ accion: 'pasar' })
    expect(sesion).not.toHaveBeenCalled()
  })

  it('un ataque bloquea en el primer intento y devuelve hasta cuándo', async () => {
    const c = ctx()
    expect(await resolverAcceso(c)).toEqual({ accion: 'bloqueada', hasta: HASTA, nuevo: true })
    expect(c.bloquear).toHaveBeenCalledTimes(1)
  })

  it('una IP ya bloqueada que ataca otra ruta escala (vuelve a llamar a bloquear)', async () => {
    const ahora = Date.parse('2029-01-01T00:00:00Z')
    const c = ctx({ vigente: new Date(ahora + TTL_PRIMERA_RUTA_SEC * 1000), ahora })
    expect(await resolverAcceso(c)).toEqual({ accion: 'bloqueada', hasta: HASTA, nuevo: false })
    expect(c.bloquear).toHaveBeenCalledTimes(1)
  })

  it('con la semana casi entera por delante, un barrido no vuelve a escribir en la base', async () => {
    const ahora = Date.parse('2029-01-01T00:00:00Z')
    const vigente = new Date(ahora + TTL_SEGUNDA_RUTA_SEC * 1000 - 60_000)
    const c = ctx({ vigente, ahora })
    expect(await resolverAcceso(c)).toEqual({ accion: 'bloqueada', hasta: vigente, nuevo: false })
    expect(c.bloquear).not.toHaveBeenCalled()
    // Un día después sí: la reincidencia renueva la semana.
    const despues = ctx({ vigente, ahora: ahora + 86_400_000 })
    await resolverAcceso(despues)
    expect(despues.bloquear).toHaveBeenCalledTimes(1)
  })

  it('si la escritura falla, el request se rechaza igual (sin fecha)', async () => {
    const r = await resolverAcceso(ctx({ bloquear: async () => { throw new Error('turso') } }))
    expect(r).toEqual({ accion: 'bloqueada', hasta: null, nuevo: true })
  })

  describe('nunca me bloquea a mí', () => {
    it('con sesión admin, un ataque pasa y no se escribe bloqueo', async () => {
      const c = ctx({ sesionAdmin: async () => true })
      expect(await resolverAcceso(c)).toEqual({ accion: 'pasar', desbloquear: false })
      expect(c.bloquear).not.toHaveBeenCalled()
    })
    it('desde una IP mía (sin sesión), tampoco', async () => {
      const c = ctx({ ipPropia: async () => true })
      expect((await resolverAcceso(c)).accion).toBe('pasar')
      expect(c.bloquear).not.toHaveBeenCalled()
    })
    it('si mi IP estaba bloqueada, al volver con sesión se desbloquea', async () => {
      const c = ctx({ amenaza: false, canonicalPath: '/admin', vigente: HASTA, sesionAdmin: async () => true })
      expect(await resolverAcceso(c)).toEqual({ accion: 'pasar', desbloquear: true })
    })
    it('una tarea mía con CRON_SECRET pasa aunque su IP esté bloqueada', async () => {
      const c = ctx({ amenaza: false, canonicalPath: '/', vigente: HASTA, maquinaAutenticada: () => true })
      expect(await resolverAcceso(c)).toEqual({ accion: 'pasar' })
    })
    it('si la consulta de sesión falla, se sigue con la de IP propia', async () => {
      const c = ctx({ sesionAdmin: async () => { throw new Error('x') }, ipPropia: async () => true })
      expect((await resolverAcceso(c)).accion).toBe('pasar')
    })
  })

  describe('con la IP bloqueada y sin ataque', () => {
    it('el login sigue abierto', async () => {
      expect(await resolverAcceso(ctx({ amenaza: false, vigente: HASTA, canonicalPath: '/login' }))).toEqual({ accion: 'pasar' })
    })
    it('los endpoints de máquina siguen abiertos', async () => {
      expect(await resolverAcceso(ctx({ amenaza: false, vigente: HASTA, canonicalPath: '/api/health' }))).toEqual({ accion: 'pasar' })
    })
    it('el resto ve la página de bloqueo, sin re-bloquear', async () => {
      const c = ctx({ amenaza: false, vigente: HASTA, canonicalPath: '/' })
      expect(await resolverAcceso(c)).toEqual({ accion: 'bloqueada', hasta: HASTA, nuevo: false })
      expect(c.bloquear).not.toHaveBeenCalled()
    })
  })

  describe('terceros inocentes', () => {
    it('un ataque que pidió otra página se rechaza sin bloquear la IP', async () => {
      const c = ctx({ headers: new Headers({ 'sec-fetch-site': 'cross-site' }) })
      expect(await resolverAcceso(c)).toEqual({ accion: 'rechazar' })
      expect(c.bloquear).not.toHaveBeenCalled()
    })
    it('un enlace roto de mi propio sitio tampoco bloquea a nadie', async () => {
      const c = ctx({ headers: new Headers({ 'sec-fetch-site': 'same-origin' }) })
      expect(await resolverAcceso(c)).toEqual({ accion: 'rechazar' })
      expect(c.bloquear).not.toHaveBeenCalled()
    })
    it('Googlebot verificado por DNS pasa', async () => {
      const c = ctx({ headers: new Headers({ 'user-agent': 'Googlebot/2.1' }), buscador: async () => 'verificado' })
      expect(await resolverAcceso(c)).toEqual({ accion: 'pasar' })
      expect(c.bloquear).not.toHaveBeenCalled()
    })
    it('si el DNS no responde, el buscador no se bloquea: se rechaza', async () => {
      const c = ctx({ headers: new Headers({ 'user-agent': 'bingbot/2.0' }), buscador: async () => 'desconocido' })
      expect(await resolverAcceso(c)).toEqual({ accion: 'rechazar' })
      expect(c.bloquear).not.toHaveBeenCalled()
    })
    it('un falso Googlebot se bloquea como cualquiera', async () => {
      const c = ctx({ headers: new Headers({ 'user-agent': 'Googlebot/2.1' }), buscador: async () => 'falso' })
      expect((await resolverAcceso(c)).accion).toBe('bloqueada')
    })
    it('un request sin IP: el ataque se rechaza, el resto pasa', async () => {
      expect(await resolverAcceso(ctx({ ip: null }))).toEqual({ accion: 'rechazar' })
    })
  })
})

describe('respuestaDeBloqueo', () => {
  const now = new Date('2029-12-31T00:00:00Z')

  it('403 con la fecha, sin caché y sin delatar la regla', async () => {
    const r = respuestaDeBloqueo({ hasta: HASTA, accept: 'text/html,application/xhtml+xml', now })
    expect(r.status).toBe(403)
    expect(r.headers.get('cache-control')).toBe('no-store')
    expect(r.headers.get('retry-after')).toBe('86400')
    const html = await r.text()
    expect(html).toContain('Acceso bloqueado')
    expect(html).toContain('bloqueada automáticamente hasta')
    expect(html).not.toMatch(/honeypot|recon_cms|secrets_probing|wp-login/i)
  })

  it('a un cliente sin HTML le responde texto plano', async () => {
    const r = respuestaDeBloqueo({ hasta: HASTA, accept: '*/*', now })
    expect(r.headers.get('content-type')).toContain('text/plain')
    expect(await r.text()).toContain('Acceso bloqueado')
  })

  it('sin bloqueo de IP dice "Solicitud rechazada"', async () => {
    const r = respuestaDeBloqueo({ hasta: null, accept: 'text/html', now })
    expect(r.status).toBe(403)
    expect(r.headers.get('retry-after')).toBeNull()
    expect(await r.text()).toContain('Solicitud rechazada')
  })
})
