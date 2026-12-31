import { describe, expect, it } from 'vitest'
import { diaDeFecha, diaDeInstante, diasHasta } from '../src/lib/fecha-co'
import { estadoDe, estadoDeFecha, estadoPorDias, mechaQuemada, porAtender, proximoCobro, sumarMeses, umbralDe, UMBRALES } from '../src/lib/vencimientos/reglas'
import { avisosDelDia, empeora, horaDeEntrega, redactar, textoAviso } from '../src/lib/vencimientos/avisos'
import { contarEstados, simular, venceEn } from '../src/lib/vencimientos/simulacion'
import { lugarFicha } from '../src/lib/vencimientos/lugar-ficha'
import { acomodar, altoCarril, filas, FILA, MARGEN, NODOS, posicion } from '../src/lib/vencimientos/horizonte'
import { FASES, faseDe } from '../src/lib/vencimientos/vida-dominio'
import { aDia, aFecha, aNumero, avisosPara, cuerpoPara, pareceLlave, problemaDe, type Anotacion } from '../src/lib/vencimientos/anotar'
import { armar, sitioDe, type Filas } from '../src/lib/vencimientos/armar'
import { botonesDe } from '../src/lib/vencimientos/botones'
import { anotarConsulta, dondeSeRenueva, leerRegistro, tocaConsultar } from '../src/lib/vencimientos/rdap'
import { consecuencia, cuando, fechaDeDia, haceCuanto, situacion } from '../src/lib/vencimientos/textos'
import type { Vencimiento } from '../src/lib/vencimientos/tipos'

const DIA = 86_400_000
// Las 9 de la mañana en Bogotá del 10 de marzo de 2027.
const AHORA = Date.parse('2027-03-10T14:00:00Z')
const enDias = (d: number) => (diaDeInstante(AHORA) + d) * DIA

const v = (x: Partial<Vencimiento> = {}): Vencimiento => ({
  clave: 'dominio:1',
  tipo: 'dominio',
  id: 1,
  nombre: 'ejemplo.com',
  carril: 'p1',
  vence: enDias(20),
  auto: true,
  marca: 'domain_alert:1',
  enlace: '/admin/costs',
  ...x,
})

describe('días de calendario en Colombia', () => {
  it('una fecha de formulario (medianoche UTC) no se corre al día anterior', () => {
    expect(diaDeFecha(Date.parse('2027-03-15T00:00:00Z'))).toBe(diaDeInstante(Date.parse('2027-03-15T14:00:00Z')))
  })

  it('un instante cuenta en el día colombiano en que cae', () => {
    // Las 2 a. m. UTC del 15 son las 9 p. m. del 14 en Bogotá.
    expect(diaDeFecha(Date.parse('2027-03-15T02:00:00Z'))).toBe(diaDeFecha(Date.parse('2027-03-14T00:00:00Z')))
  })

  it('de noche no le quita un día a lo que falta', () => {
    const vence = Date.parse('2027-03-15T00:00:00Z')
    const manana = Date.parse('2027-03-10T13:00:00Z')
    const noche = Date.parse('2027-03-11T02:30:00Z') // 9:30 p. m. del 10 en Bogotá
    expect(diasHasta(vence, manana)).toBe(5)
    expect(diasHasta(vence, noche)).toBe(5)
  })
})

describe('umbrales', () => {
  it('bordes: el día del vencimiento todavía no está vencido', () => {
    const u = UMBRALES.dominio
    expect([31, 30, 8, 7, 0, -1].map((d) => estadoPorDias(d, u))).toEqual(['ok', 'soon', 'soon', 'critical', 'critical', 'overdue'])
  })

  it('un certificado no alerta mientras su renovación automática todavía puede ocurrir', () => {
    expect(estadoDeFecha('certificado', new Date(enDias(29)), AHORA)).toBe('ok')
    expect(estadoDeFecha('certificado', new Date(enDias(14)), AHORA)).toBe('ok')
    expect(estadoDeFecha('certificado', new Date(enDias(13)), AHORA)).toBe('soon')
  })

  it('lo mensual usa otra vara, y si se renueva solo no avisa', () => {
    expect(umbralDe({ tipo: 'servicio', ciclo: 'monthly', auto: false })).toMatchObject({ pronto: 7, avisa: 'soon' })
    expect(umbralDe({ tipo: 'servicio', ciclo: 'monthly', auto: true }).avisa).toBeNull()
    expect(umbralDe({ tipo: 'servicio', ciclo: 'usage', auto: true }).avisa).toBeNull()
    expect(umbralDe({ tipo: 'servicio', ciclo: 'annual', auto: true }).avisa).toBe('soon')
  })

  it('un sitio caído o lento no depende de ninguna fecha', () => {
    expect(estadoDe(v({ tipo: 'sitio', vence: null, salud: 'caido' }), AHORA)).toBe('overdue')
    expect(estadoDe(v({ tipo: 'sitio', vence: null, salud: 'lento' }), AHORA)).toBe('soon')
    expect(estadoDe(v({ vence: null }), AHORA)).toBeNull()
  })

  it('la mecha va de 0 (entra en aviso) a 1 (llegó el día)', () => {
    const u = UMBRALES.dominio
    expect(mechaQuemada(30, u)).toBe(0)
    expect(mechaQuemada(15, u)).toBe(0.5)
    expect(mechaQuemada(0, u)).toBe(1)
    expect(mechaQuemada(-9, u)).toBe(1)
    expect(mechaQuemada(200, u)).toBe(0)
  })
})

describe('próximo cobro de lo que se renueva solo', () => {
  it('no se atrasa solo porque nadie actualizó la fecha', () => {
    const viejo = Date.parse('2026-12-20T00:00:00Z')
    expect(new Date(proximoCobro(viejo, 'monthly', AHORA)).toISOString().slice(0, 10)).toBe('2027-03-20')
    expect(new Date(proximoCobro(viejo, 'annual', AHORA)).toISOString().slice(0, 10)).toBe('2027-12-20')
    expect(new Date(proximoCobro(viejo, 'quarterly', AHORA)).toISOString().slice(0, 10)).toBe('2027-03-20')
  })

  it('conserva el día 31 y no se inventa fechas', () => {
    const ene31 = diaDeFecha(Date.parse('2027-01-31T00:00:00Z'))
    expect(new Date(sumarMeses(ene31, 1) * DIA).toISOString().slice(0, 10)).toBe('2027-02-28')
    expect(new Date(sumarMeses(ene31, 2) * DIA).toISOString().slice(0, 10)).toBe('2027-03-31')
    // Desde el 31 de enero, pasado febrero, vuelve al 31 y no se queda en el 28.
    expect(new Date(proximoCobro(Date.parse('2027-01-31T00:00:00Z'), 'monthly', AHORA)).toISOString().slice(0, 10)).toBe('2027-03-31')
  })

  it('una fecha futura o sin ciclo se queda igual', () => {
    expect(proximoCobro(enDias(3), 'monthly', AHORA)).toBe(enDias(3))
    expect(proximoCobro(enDias(-3), 'one_time', AHORA)).toBe(enDias(-3))
  })
})

describe('avisos del día', () => {
  it('avisa al entrar y al empeorar, nunca dos veces por lo mismo', () => {
    const uno = v({ vence: enDias(20) })
    const primera = avisosDelDia([uno], {}, AHORA)
    expect(primera.avisos).toHaveLength(1)
    expect(primera.marcas).toEqual({ 'domain_alert:1': 'soon' })
    expect(avisosDelDia([uno], primera.marcas, AHORA).avisos).toHaveLength(0)
    expect(avisosDelDia([v({ vence: enDias(6) })], primera.marcas, AHORA).avisos.map((a) => a.estado)).toEqual(['critical'])
  })

  it('respeta las marcas que ya hay en producción', () => {
    const marcas = { 'domain_alert:1': 'critical', 'domain_alert:4': 'soon' } as const
    const vs = [v({ vence: enDias(5) }), v({ clave: 'dominio:4', id: 4, marca: 'domain_alert:4', vence: enDias(14) })]
    expect(avisosDelDia(vs, marcas, AHORA).avisos).toHaveLength(0)
  })

  it('lo que se resolvió sale de las marcas, para volver a avisar el año que viene', () => {
    expect(avisosDelDia([v({ vence: enDias(300) })], { 'domain_alert:1': 'critical' }, AHORA)).toEqual({ avisos: [], marcas: {} })
  })

  it('una cuenta solo avisa cuando se pasa de la fecha', () => {
    const cuenta = v({ tipo: 'cobro', marca: 'invoice_alert:9', auto: false, vence: enDias(2) })
    expect(avisosDelDia([cuenta], {}, AHORA)).toEqual({ avisos: [], marcas: {} })
    expect(avisosDelDia([{ ...cuenta, vence: enDias(-1) }], {}, AHORA).avisos).toHaveLength(1)
  })

  it('los hitos y seguimientos se ven en la página, pero no suenan', () => {
    expect(avisosDelDia([v({ tipo: 'hito', marca: null, vence: enDias(-3) })], {}, AHORA).avisos).toHaveLength(0)
  })

  it('forzar repite lo que está en alerta sin tocar lo que está bien', () => {
    const vs = [v({ vence: enDias(5) }), v({ id: 2, marca: 'domain_alert:2', vence: enDias(200) })]
    expect(avisosDelDia(vs, { 'domain_alert:1': 'critical' }, AHORA, true).avisos).toHaveLength(1)
  })

  it('empeora ignora una marca que no reconoce', () => {
    expect(empeora('soon', 'raro' as never)).toBe(true)
    expect(empeora('ok', undefined)).toBe(false)
  })

  it('el texto no lleva el nombre del cliente ni el monto: pasa por un servidor ajeno', () => {
    const cuenta = v({ tipo: 'cobro', nombre: 'CC-2027-004', auto: false, vence: enDias(-10), desde: enDias(-40), quien: 'Cliente Ficticio', detalle: '$ 900.000' })
    const { avisos } = avisosDelDia([{ ...cuenta, marca: 'invoice_alert:9' }], {}, AHORA)
    const texto = textoAviso(avisos[0]!, AHORA)
    expect(texto).toBe('La cuenta CC-2027-004 lleva 40 días sin pagar')
    expect(JSON.stringify(redactar(avisos, AHORA))).not.toMatch(/Ficticio|900/)
  })

  it('una llave que ya se llama "Llave de algo" no se nombra dos veces', () => {
    const llave = (nombre: string) => textoAviso(avisosDelDia([v({ tipo: 'llave', nombre, auto: false, vence: enDias(3) })], {}, AHORA).avisos[0]!, AHORA)
    expect(llave('Llave de mapas')).toBe('Llave de mapas caduca en 3 días (13 mar)')
    expect(llave('API de correo')).toBe('La llave API de correo caduca en 3 días (13 mar)')
  })

  it('la prioridad máxima es solo para lo que se apaga', () => {
    const aviso = (x: Partial<Vencimiento>) => avisosDelDia([v(x)], {}, AHORA).avisos
    expect(redactar(aviso({ vence: enDias(3) }), AHORA).prioridad).toBe(5)
    expect(redactar(aviso({ vence: enDias(20) }), AHORA).prioridad).toBe(4)
    expect(redactar(aviso({ tipo: 'cobro', auto: false, vence: enDias(-2) }), AHORA).prioridad).toBe(3)
    expect(redactar(aviso({ vence: enDias(3) }), AHORA).titulo).toBe('ejemplo.com vence en 3 días (13 mar)')
  })

  it('de madrugada la entrega espera a las 8 de la mañana', () => {
    const iso = (t: number | undefined) => (t ? new Date(t * 1000).toISOString() : null)
    // El cron corre a las 08:00 UTC: 3 a. m. en Bogotá.
    expect(iso(horaDeEntrega(Date.parse('2027-03-10T08:00:00Z')))).toBe('2027-03-10T13:00:00.000Z')
    // 10 p. m. en Bogotá: al día siguiente.
    expect(iso(horaDeEntrega(Date.parse('2027-03-11T03:00:00Z')))).toBe('2027-03-11T13:00:00.000Z')
    expect(horaDeEntrega(AHORA)).toBeUndefined()
  })
})

describe('adelantar el tiempo', () => {
  it('ejecuta las reglas reales: los mismos avisos que saldrían corriendo el chequeo cada día', () => {
    const vs = [v({ vence: enDias(33), auto: false })]
    const dias = simular(vs, {}, AHORA, 60)
    expect(dias.flatMap((d) => d.avisos.map((a) => [d.dia, a.estado]))).toEqual([
      [3, 'soon'],
      [26, 'critical'],
      [34, 'overdue'],
    ])
  })

  it('un dominio con renovación automática salta un año al pasar su fecha', () => {
    const hoy = diaDeInstante(AHORA)
    const d = v({ vence: enDias(5) })
    expect(venceEn(d, hoy, hoy + 5)! - hoy).toBe(5)
    expect(venceEn(d, hoy, hoy + 6)! - hoy).toBeGreaterThan(360)
    expect(simular([d], { 'domain_alert:1': 'critical' }, AHORA, 40)).toEqual([{ dia: 6, avisos: [], renueva: ['dominio:1'] }])
  })

  it('si la renovación falla, el mismo dominio termina vencido y avisa', () => {
    const d = v({ vence: enDias(5) })
    const r = simular([d], { 'domain_alert:1': 'critical' }, AHORA, 40, true)
    expect(r).toHaveLength(1)
    expect(r[0]).toMatchObject({ dia: 6, renueva: [] })
    expect(r[0]!.avisos[0]!.estado).toBe('overdue')
  })

  it('un certificado sano se renueva antes de llegar al umbral y nunca avisa', () => {
    const c = v({ tipo: 'certificado', marca: 'ssl_alert:1', vence: enDias(40) })
    const r = simular([c], {}, AHORA, 200)
    expect(r.every((d) => d.avisos.length === 0)).toBe(true)
    expect(r.filter((d) => d.renueva.length).length).toBeGreaterThanOrEqual(2)
  })

  it('un certificado que ya pasó la ventana no se arregla solo en la simulación', () => {
    const hoy = diaDeInstante(AHORA)
    expect(venceEn(v({ tipo: 'certificado', vence: enDias(9) }), hoy, hoy + 8)! - hoy).toBe(9)
  })

  it('cuenta estados sin dejar de contar los sitios caídos', () => {
    const vs = [v({ vence: enDias(5), auto: false }), v({ tipo: 'sitio', vence: null, salud: 'caido' })]
    expect(contarEstados(vs, AHORA)).toEqual({ overdue: 1, critical: 1, soon: 0, ok: 0 })
    expect(contarEstados(vs, AHORA, 10)).toEqual({ overdue: 2, critical: 0, soon: 0, ok: 0 })
  })
})

describe('geometría del horizonte', () => {
  it('es monótona, pasa por los nodos y no se sale del dibujo', () => {
    let previa = -1
    for (let d = -400; d <= 900; d++) {
      const x = posicion(d)
      expect(x).toBeGreaterThanOrEqual(previa)
      expect(x).toBeGreaterThanOrEqual(0)
      expect(x).toBeLessThanOrEqual(1)
      previa = x
    }
    for (const [d, x] of NODOS) expect(posicion(d)).toBeCloseTo(x, 10)
  })

  it('lo que se decide pronto ocupa más que lo lejano', () => {
    expect(posicion(30) - posicion(0)).toBeGreaterThan(posicion(365) - posicion(30))
  })

  it('ninguna marca tapa a otra de su misma fila', () => {
    const xs = [0.3, 0.31, 0.32, 0.5, 0.52, 0.9].map((x, i) => ({ clave: `m${i}`, x }))
    const f = filas(xs, 0.05)
    for (const a of xs) for (const b of xs) if (a !== b && f.get(a.clave) === f.get(b.clave)) expect(Math.abs(a.x - b.x)).toBeGreaterThanOrEqual(0.05)
    expect(Math.max(...f.values())).toBe(2)
  })
})

describe('alto de los carriles', () => {
  it('no reserva sitio para el peor día', () => {
    expect([altoCarril(1, 1), altoCarril(1, 6), altoCarril(2, 6), altoCarril(5, 9)]).toEqual([1, 2, 2, 3])
  })

  it('por muchas que se junten, ninguna marca se sale de su carril', () => {
    for (const alto of [1, 2, 3])
      for (const n of [1, 2, 3, 7]) {
        const y = [...acomodar(Array.from({ length: n }, (_, i) => ({ clave: `m${i}`, x: 0.125 })), 0.05, alto).values()]
        const limite = (alto * FILA + MARGEN) / 2 - 16
        for (const v of y) expect(Math.abs(v)).toBeLessThanOrEqual(limite + 0.01)
        expect(new Set(y).size).toBe(n)
      }
  })
})

describe('lugar de la ficha', () => {
  const tocan = (a: { left: number; top: number; width: number; height: number }, b: typeof a) =>
    a.left < b.left + b.width && b.left < a.left + a.width && a.top < b.top + b.height && b.top < a.top + a.height

  it('no tapa lo que explica, ni se sale de la pantalla, en ninguna parte de ella', () => {
    const [vw, vh] = [1440, 900]
    for (const alto of [180, 320, 460])
      for (let x = 250; x < vw - 40; x += 90)
        for (let y = 20; y < vh - 40; y += 60) {
          const ancla = { left: x, top: y, width: 32, height: 32 }
          const s = lugarFicha(ancla, alto, vw, vh)
          expect(tocan(s, ancla)).toBe(false)
          expect(s.left >= 0 && s.top >= 0 && s.left + s.width <= vw && s.top + s.height <= vh).toBe(true)
        }
  })

  it('en el celular siempre es una hoja abajo', () => {
    expect(lugarFicha({ left: 40, top: 300, width: 32, height: 32 }, 400, 390, 844)).toMatchObject({ modo: 'hoja', left: 10, width: 370 })
  })
})

describe('vida de un dominio', () => {
  it('las fases son contiguas y cubren todo', () => {
    for (let i = 1; i < FASES.length; i++) expect(FASES[i]!.desde).toBe(FASES[i - 1]!.hasta)
    expect([10, 0, -1, -45, -46, -75, -76, -80, -81].map((d) => faseDe(d))).toEqual([
      'activo', 'activo', 'gracia', 'gracia', 'rescate', 'rescate', 'borrado', 'borrado', 'libre',
    ])
  })

  it('si el registro dice la fase, manda sobre la cuenta de días', () => {
    expect(faseDe(-3, ['redemption period'])).toBe('rescate')
    expect(faseDe(-3, ['pendingDelete', 'pending delete'])).toBe('borrado')
    expect(faseDe(20, ['auto renew period'])).toBe('activo')
  })
})

describe('registro de dominios', () => {
  const H = 3_600_000
  it('pregunta a diario cerca de la fecha y cada semana si está lejos', () => {
    expect(tocaConsultar(undefined, enDias(200), AHORA)).toBe(true)
    expect(tocaConsultar({ intento: AHORA - 24 * H, ok: AHORA - 24 * H }, enDias(200), AHORA)).toBe(false)
    expect(tocaConsultar({ intento: AHORA - 8 * 24 * H, ok: AHORA - 8 * 24 * H }, enDias(200), AHORA)).toBe(true)
    expect(tocaConsultar({ intento: AHORA - 24 * H, ok: AHORA - 24 * H }, enDias(10), AHORA)).toBe(true)
    expect(tocaConsultar({ intento: AHORA - 24 * H, ok: AHORA - 24 * H }, enDias(-10), AHORA)).toBe(true)
    // Dos corridas el mismo día no preguntan dos veces.
    expect(tocaConsultar({ intento: AHORA - 2 * H, ok: null }, null, AHORA)).toBe(false)
  })

  it('si no responde conserva lo que sabía', () => {
    const previa = { intento: 1, ok: 1, registrador: 'Ejemplo Inc', estados: ['ok'], antes: null, cambio: null }
    expect(anotarConsulta(previa, { vence: null, registrador: null, estados: [] }, enDias(5), AHORA)).toEqual({ ...previa, intento: AHORA })
  })

  it('recuerda la fecha vieja solo cuando el registro la corrigió de día', () => {
    const r = { vence: enDias(370), registrador: 'NAMECHEAP INC', estados: ['client transfer prohibited'] }
    expect(anotarConsulta(undefined, r, enDias(5), AHORA)).toMatchObject({ ok: AHORA, antes: enDias(5), cambio: AHORA })
    // Misma fecha con otra hora: no es una corrección.
    expect(anotarConsulta(undefined, { ...r, vence: enDias(5) + 9 * H }, enDias(5), AHORA)).toMatchObject({ antes: null, cambio: null })
  })

  it('una fila corrupta no rompe nada', () => {
    expect(leerRegistro('{')).toEqual({})
    expect(leerRegistro('[1]')).toEqual({})
    expect(leerRegistro(null)).toEqual({})
  })

  it('no manda a renovar a un mayorista', () => {
    expect(dondeSeRenueva('NAMECHEAP INC')).toMatchObject({ nombre: 'Namecheap', url: 'https://www.namecheap.com/' })
    expect(dondeSeRenueva('Tucows Domains Inc.')).toEqual({ nombre: 'Tucows Domains', url: null })
    expect(dondeSeRenueva(null)).toBeNull()
  })
})

describe('armar el tablero', () => {
  const f = (x: Partial<Filas> = {}): Filas => ({ proyectos: [], servicios: [], monitores: [], incidentes: [], cobros: [], libro: [], hitos: [], seguimientos: [], rdap: {}, ...x })
  const servicio = (x: Partial<Filas['servicios'][number]>) => ({
    id: 1, projectId: null, nombre: 'ejemplo.com', categoria: 'domain', proveedor: null, url: null, costo: null, moneda: 'USD', ciclo: 'annual' as const, vence: null, auto: true, ...x,
  })
  const monitor = (x: Partial<Filas['monitores'][number]>) => ({
    id: 1, projectId: null, nombre: 'Ejemplo', url: 'https://ejemplo.com', pausado: false, estado: 'up', revisado: new Date(AHORA - 300_000), ms: 300, certificado: new Date(enDias(60)), ...x,
  })

  it('reconoce el sitio detrás de una URL o un nombre', () => {
    expect(sitioDe('https://www.ejemplo.com/hola')).toBe('ejemplo.com')
    expect(sitioDe('Dominio ejemplo.com.co')).toBe('ejemplo.com.co')
    expect(sitioDe('https://uno.vercel.app/x')).toBe('uno.vercel.app')
    expect(sitioDe('Sin dominio')).toBeNull()
  })

  it('junta en un carril el dominio, el certificado y el sitio aunque el monitor no tenga proyecto', () => {
    const t = armar(
      f({
        proyectos: [{ id: 7, titulo: 'Panadería', estado: 'activo', url: 'https://ejemplo.com' }],
        servicios: [servicio({ vence: new Date(enDias(9)) })],
        monitores: [monitor({ estado: 'down' })],
        incidentes: [{ monitorId: 1, desde: new Date(AHORA - 3 * 3_600_000) }],
      }),
      AHORA
    )
    expect(t.carriles.map((c) => [c.clave, c.pulso])).toEqual([['p7', 'caido']])
    expect(t.vencimientos.map((x) => x.tipo).sort()).toEqual(['certificado', 'dominio', 'sitio'])
  })

  it('un proyecto activo gana sobre su versión entregada con el mismo dominio', () => {
    const t = armar(
      f({
        proyectos: [
          { id: 6, titulo: 'Vieja', estado: 'completado', url: 'https://ejemplo.com' },
          { id: 11, titulo: 'Nueva', estado: 'activo', url: 'https://ejemplo.com' },
        ],
        monitores: [monitor({ projectId: 6 })],
        servicios: [servicio({ projectId: 11, vence: new Date(enDias(9)) })],
      }),
      AHORA
    )
    expect(t.carriles.map((c) => c.titulo)).toEqual(['Nueva'])
  })

  it('dos sitios prestados no se mezclan', () => {
    const t = armar(f({ monitores: [monitor({ url: 'https://a.vercel.app' }), monitor({ id: 2, url: 'https://b.vercel.app' })] }), AHORA)
    expect(t.carriles).toHaveLength(2)
  })

  it('lo pausado no es una alerta, pero tampoco está cubierto', () => {
    const t = armar(f({ monitores: [monitor({ pausado: true, estado: 'down', certificado: new Date(enDias(-95)) })] }), AHORA)
    expect(t.vencimientos).toEqual([])
    expect(t.cobertura[0]!.celdas.sitio.estado).toBe('pausado')
  })

  it('con dos dominios en un proyecto, la celda cuenta el que está peor, en cualquier orden', () => {
    const uno = servicio({ projectId: 7, nombre: 'uno.com', vence: new Date(enDias(200)) })
    const dos = servicio({ id: 2, projectId: 7, nombre: 'dos.com' })
    for (const servicios of [[uno, dos], [dos, uno]]) {
      const t = armar(f({ proyectos: [{ id: 7, titulo: 'Panadería', estado: 'activo', url: null }], servicios }), AHORA)
      expect(t.cobertura[0]!.celdas.dominio).toMatchObject({ estado: 'ciego', arreglo: { hacer: 'consultar', id: 2 } })
    }
  })

  it('una vigilancia en pausa no tapa a otra que sí corre', () => {
    const viva = monitor({ projectId: 7 })
    const pausada = monitor({ id: 2, projectId: 7, url: 'https://ejemplo.com/blog', pausado: true })
    for (const monitores of [[viva, pausada], [pausada, viva]]) {
      const t = armar(f({ proyectos: [{ id: 7, titulo: 'Panadería', estado: 'activo', url: null }], monitores }), AHORA)
      expect([t.cobertura[0]!.celdas.sitio.estado, t.cobertura[0]!.celdas.certificado.estado]).toEqual(['cubierto', 'cubierto'])
    }
  })

  it('un sondeo viejo no cuenta como "todo bien"', () => {
    const t = armar(f({ monitores: [monitor({ revisado: new Date(AHORA - 5 * DIA) })] }), AHORA)
    expect(t.cobertura[0]!.celdas.sitio).toMatchObject({ estado: 'ciego', motivo: 'Nadie lo revisa desde hace 5 días.' })
  })

  it('un servicio gratis o por uso sin fecha no hace ruido', () => {
    const t = armar(
      f({ servicios: [servicio({ categoria: 'hosting', nombre: 'Gratis', ciclo: 'free' }), servicio({ id: 2, categoria: 'database', nombre: 'Por uso', ciclo: 'usage', costo: 3 })] }),
      AHORA
    )
    expect(t).toEqual({ vencimientos: [], carriles: [], cobertura: [], sinFecha: [] })
  })

  it('un servicio que se paga cada mes sin fecha es un punto ciego', () => {
    const t = armar(f({ servicios: [servicio({ categoria: 'hosting', nombre: 'Hosting', ciclo: 'monthly', costo: 20 })] }), AHORA)
    expect(t.cobertura[0]!.celdas.pagos).toMatchObject({ estado: 'ciego', arreglo: { hacer: 'fecha', id: 1 } })
  })

  it('el mismo dominio anotado dos veces no aparece como hueco si una fila tiene fecha', () => {
    const t = armar(f({ servicios: [servicio({ vence: new Date(enDias(200)) }), servicio({ id: 2 })] }), AHORA)
    expect(t.cobertura).toHaveLength(1)
    expect(t.cobertura[0]!.celdas.dominio.estado).toBe('a-medias')
  })

  it('un proyecto publicado que nadie vigila sale con su arreglo', () => {
    const t = armar(f({ proyectos: [{ id: 3, titulo: 'Solo', estado: 'activo', url: 'https://solo.com' }, { id: 4, titulo: 'Viejo', estado: 'archivado', url: 'https://viejo.com' }] }), AHORA)
    expect(t.cobertura).toHaveLength(1)
    expect(t.cobertura[0]!.celdas.sitio).toMatchObject({ estado: 'ciego', arreglo: { href: '/admin/monitors?project=3' } })
    // Lleva el sitio para que el formulario se abra ya escrito.
    expect(t.cobertura[0]!.celdas.dominio.arreglo).toMatchObject({ hacer: 'anotar', sitio: 'solo.com' })
  })

  it('lo anotado sin fecha no se dibuja, pero queda a mano para ponérsela', () => {
    const t = armar(f({ servicios: [servicio({ url: 'https://ejemplo.com' }), servicio({ id: 2, categoria: 'token', nombre: 'API de correo', ciclo: 'free' })] }), AHORA)
    expect(t.vencimientos).toEqual([])
    expect(t.sinFecha).toEqual([
      { id: 1, tipo: 'dominio', nombre: 'ejemplo.com', auto: true, ciclo: 'annual' },
      { id: 2, tipo: 'llave', nombre: 'API de correo', auto: false, ciclo: 'free' },
    ])
    expect(t.cobertura.find((x) => x.carril.clase === 'cuenta')!.celdas.pagos).toMatchObject({ estado: 'ciego', motivo: 'API de correo no tiene fecha: caducaría sin aviso.', arreglo: { hacer: 'fecha', id: 2 } })
  })

  it('una cuenta sin fecha límite cuenta 30 días desde que se envió, y lo dice', () => {
    const t = armar(
      f({ cobros: [{ id: 5, projectId: null, numero: 'CC-1', doc: 'cuenta_cobro', moneda: 'COP', totalCents: 100_000, emitida: new Date(AHORA - 41 * DIA), vence: null, cliente: 'Ana' }] }),
      AHORA
    )
    const c = t.vencimientos[0]!
    expect(c).toMatchObject({ supuesta: true, marca: 'invoice_alert:5', avisaAparte: false })
    expect(estadoDe(c, AHORA)).toBe('overdue')
    expect(situacion(c, -11, AHORA)).toBe('41 días sin pagar')
  })

  it('las facturas del portal se ven, pero su aviso sale por su propia tarea', () => {
    const t = armar(f({ cobros: [{ id: 5, projectId: null, numero: 'INV-1', doc: 'factura', moneda: 'COP', totalCents: 1, emitida: new Date(AHORA), vence: new Date(enDias(-3)), cliente: null }] }), AHORA)
    expect(t.vencimientos[0]!.avisaAparte).toBe(true)
  })

  it('una llave nunca se renueva sola, aunque la casilla venga marcada', () => {
    const t = armar(f({ servicios: [servicio({ categoria: 'token', nombre: 'API de correo', vence: new Date(enDias(12)) })] }), AHORA)
    expect(t.vencimientos[0]).toMatchObject({ tipo: 'llave', auto: false, marca: 'token_alert:1' })
  })
})

describe('atender primero', () => {
  it('lo que se apaga va antes que un cobro atrasado, y lo que no pide nada no sale', () => {
    const vs = [
      v({ clave: 'c', tipo: 'cobro', auto: false, vence: enDias(-40), nombre: 'CC' }),
      v({ clave: 'd', vence: enDias(5) }),
      v({ clave: 's', tipo: 'sitio', vence: null, salud: 'caido' }),
      v({ clave: 'm', tipo: 'servicio', ciclo: 'monthly', vence: enDias(1) }),
      v({ clave: 'l', vence: enDias(200) }),
    ]
    expect(porAtender(vs, AHORA).map((x) => x.v.clave)).toEqual(['s', 'd', 'c'])
  })
})

describe('textos', () => {
  it('cuenta en palabras', () => {
    expect([0, 1, -1, 5, -3].map(cuando)).toEqual(['hoy', 'mañana', 'ayer', 'en 5 días', 'hace 3 días'])
    const hoy = diaDeInstante(AHORA)
    expect(fechaDeDia(hoy, hoy)).toBe('10 mar')
    expect(fechaDeDia(hoy + 400, hoy)).toBe('13 abr 2028')
    expect(haceCuanto(AHORA - 30_000, AHORA)).toBe('hace un momento')
    expect(haceCuanto(AHORA - 3 * DIA, AHORA)).toBe('hace 3 días')
  })

  it('la consecuencia cambia según si se renueva solo', () => {
    expect(consecuencia(v(), 'soon', 20, AHORA)).toContain('Se renueva solo')
    expect(consecuencia(v({ auto: false }), 'soon', 20, AHORA)).toContain('Nadie lo va a renovar por ti')
  })
})

describe('anotar algo que vence', () => {
  const a = (x: Partial<Anotacion> = {}): Anotacion => ({ tipo: 'llave', nombre: 'API de correo', proyecto: null, fecha: '2027-06-01', auto: true, ciclo: 'monthly', costo: '', moneda: 'USD', donde: '', ...x })
  const hoy = diaDeInstante(AHORA)

  it('frena una llave pegada por error y deja pasar los nombres normales', () => {
    // Armadas a trozos: escritas enteras, un buscador de secretos las tomaría por reales.
    const llaves = [['sk', 'prueba0000prueba'].join('-'), ['ghp', 'Prueba0000Prueba0000'].join('_'), ['AIza', 'Prueba0000Prueba'].join(''), 'a1'.repeat(14)]
    for (const l of llaves) expect(pareceLlave(l), l).toBe(true)
    for (const n of ['API de correo', 'renovacion-hosting', 'sk-learn-modelos', 'Plan 2027', 'smtp2go', 'mi-tienda-de-ropa-2027-bogota.com']) expect(pareceLlave(n), n).toBe(false)
    expect(problemaDe(a({ nombre: llaves[0]! }))).toMatch(/parece la llave misma/)
  })

  it('solo exige lo que no puede averiguar', () => {
    expect(problemaDe(a())).toBeNull()
    expect(problemaDe(a({ nombre: '  ' }))).toMatch(/nombre/)
    expect(problemaDe(a({ fecha: '' }))).toMatch(/fecha/)
    // La fecha de un dominio la trae el registro.
    expect(problemaDe(a({ tipo: 'dominio', nombre: 'tusitio.com', fecha: '' }))).toBeNull()
    expect(problemaDe(a({ tipo: 'dominio', nombre: 'tusitio' }))).toMatch(/dominio completo/)
  })

  it('entiende los montos como se escriben aquí', () => {
    expect(['45.000', '1.250.000', '12,50', '12.50', '1.234,56', '$ 20', '', 'gratis'].map(aNumero)).toEqual([45_000, 1_250_000, 12.5, 12.5, 1234.56, 20, null, null])
  })

  it('manda lo que corresponde a cada tipo', () => {
    expect(cuerpoPara(a({ costo: '20' }))).toMatchObject({ category: 'token', billingCycle: 'free', autoRenew: false, cost: null, url: null, renewalDate: '2027-06-01' })
    expect(cuerpoPara(a({ tipo: 'dominio', nombre: ' https://TuSitio.com/inicio ', fecha: '' }))).toMatchObject({ category: 'domain', billingCycle: 'annual', autoRenew: true, renewalDate: null, url: 'https://tusitio.com' })
    expect(cuerpoPara(a({ tipo: 'servicio', costo: '45.000', moneda: 'COP', ciclo: 'quarterly', proyecto: 3 }))).toMatchObject({ category: 'subscription', billingCycle: 'quarterly', cost: 45_000, currency: 'COP', projectId: 3 })
  })

  it('promete los mismos avisos que después salen', () => {
    // A los 30 días, a los 7, y el día siguiente si nadie la cambió.
    expect(avisosPara(a(), hoy + 60, AHORA)).toEqual([hoy + 30, hoy + 53, hoy + 61])
    // Un dominio que se renueva solo no llega a vencerse.
    expect(avisosPara(a({ tipo: 'dominio' }), hoy + 60, AHORA)).toEqual([hoy + 30, hoy + 53])
    // Lo mensual que se cobra solo no suena nunca.
    expect(avisosPara(a({ tipo: 'servicio' }), hoy + 20, AHORA)).toEqual([])
    // Si ya había avisado, no promete repetirlo.
    expect(avisosPara(a(), hoy + 20, AHORA, 'soon')).toEqual([hoy + 13, hoy + 21])
  })

  it('las fechas del formulario van y vuelven sin correrse', () => {
    expect(aFecha(aDia('2028-02-29')!)).toBe('2028-02-29')
    expect(aDia('')).toBeNull()
  })
})

describe('qué se puede hacer con cada cosa', () => {
  const textos = (x: Partial<Vencimiento>, estado: Parameters<typeof botonesDe>[1], lectura = false) => botonesDe(v(x), estado, lectura).map((b) => b.texto)

  it('un dominio en alerta lleva a donde se renueva, si se sabe dónde es', () => {
    expect(textos({ quien: 'Namecheap' }, 'critical')).toEqual(['Renovar en Namecheap', 'Comprobar fecha'])
    expect(textos({ quien: 'Namecheap' }, 'ok')).toEqual(['Comprobar fecha'])
    expect(textos({ quien: 'Registrador desconocido' }, 'critical')).toEqual(['Comprobar fecha'])
  })

  it('en la demo no queda ningún botón que escriba', () => {
    for (const tipo of ['dominio', 'servicio', 'llave', 'sitio', 'certificado', 'cobro', 'hito', 'seguimiento'] as const) {
      for (const estado of ['overdue', 'ok'] as const) expect(botonesDe(v({ tipo, quien: 'Namecheap' }), estado, true).filter((b) => b.accion)).toEqual([])
    }
    // Ni uno que lleve a una página vetada: la página le quita el enlace.
    expect(botonesDe(v({ tipo: 'cobro', enlace: '' }), 'overdue', true)).toEqual([])
  })

  it('lo demás abre su página', () => {
    expect(botonesDe(v({ tipo: 'cobro', enlace: '/admin/cuentas-cobro/5' }), 'overdue', false)).toMatchObject([{ texto: 'Abrir la cuenta', href: '/admin/cuentas-cobro/5' }])
    expect(textos({ tipo: 'sitio', sitio: 'https://ejemplo.com' }, 'overdue')).toEqual(['Abrir el sitio', 'Ver en Monitoreo'])
    expect(textos({ tipo: 'llave' }, 'soon')).toEqual(['Cambiar fecha'])
  })
})
