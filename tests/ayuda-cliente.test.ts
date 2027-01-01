// La ayuda de las páginas que abre un cliente con un enlace. Además de lo de
// siempre (que cada selector exista), aquí se cuida lo que no puede hacer: aceptar,
// pagar o interpretar un contrato por la persona.
import { describe, expect, it } from 'vitest'
import { ACUERDO, AYUDA_CLIENTE, CONTEXTO_CLIENTE, CONTEXTO_COBRO, PROPUESTA } from '../src/data/ayuda/cliente'
import { CUPOS_POR_DEFECTO } from '../src/data/cotiza'
import { STATUS_LABELS } from '../src/lib/payments-state'
import { anchoPct, escalones } from '../src/lib/motion/ayuda/cono'
import { contar } from '../src/lib/motion/ayuda/cupos'
import { cadenas, comprobarPistas, comprobarRecorrido, comprobarTextos, existe, fuenteDe, leer, marcas, textosDe, type Fuentes } from './ayuda-comun'

const FUENTES: Fuentes = {
  [PROPUESTA]: ['src/pages/propuesta/[token].astro', 'src/components/plano/vista-render.ts'],
  [ACUERDO]: ['src/pages/acuerdo/[token].astro'],
}
const COBRO = ['src/pages/c/[code].astro', 'src/pages/pay.astro', 'src/pages/mis-pagos.astro']
const fuente = fuenteDe(FUENTES)
const html = [...Object.keys(FUENTES).map(fuente), ...COBRO.map(leer)].join('\n')
const { recorridos, pistas, zonas } = AYUDA_CLIENTE

describe('selectores contra el código', () => {
  it.each(recorridos.map((r) => [r.id, r] as const))('%s', (_, r) => comprobarRecorrido(r, fuente))
  it('mapa', () => zonas.forEach((z) => existe(z.selector, fuente(z.pagina), z.titulo)))
  it('pistas', () => comprobarPistas(AYUDA_CLIENTE, html, marcas(html, 'Pista')))
  it('todos dicen en qué estado se ofrecen: una propuesta aceptada no se acepta otra vez', () => {
    for (const r of recorridos) expect(r.si, r.id).toBeTruthy()
  })
  it('ninguna pista queda dentro de lo que la propuesta vuelve a pintar', () => {
    expect(leer('src/components/plano/vista-render.ts')).not.toMatch(/data-pista|PistaCliente/)
  })
})

describe('la persona decide', () => {
  it('las casillas de aceptación las marca ella', () => {
    const casillas = recorridos.flatMap((r) => r.pasos.filter((p) => p.objetivo === '[data-ayuda="acepto"]'))
    expect(casillas).toHaveLength(2)
    for (const p of casillas) expect(p.texto).toMatch(/nunca lo hace por ti/)
    // Nada que se abra solo: «Llévame» no existe en un paso sin `abrir`.
    for (const r of recorridos) for (const p of r.pasos) expect(p.abrir, `${r.id}: ${p.titulo}`).toBeUndefined()
  })

  it('no interpreta el contrato: manda a leer el texto formal', () => {
    expect(pistas['texto-formal'].que).toMatch(/El acuerdo es el texto formal/)
    for (const t of textosDe(AYUDA_CLIENTE)) expect(t, t).not.toMatch(/te garantiz|tienes derecho|legalmente|no te obliga/i)
  })

  it('el enlace no se guarda ni se nombra', () => {
    expect(CONTEXTO_CLIENTE).toMatchObject({ usuario: 'visita', rol: 'visitante' })
    expect(CONTEXTO_COBRO.soloPistas).toBe(true)
  })

  it('los estados de pago son los de la máquina de estados', () => {
    for (const e of Object.values(STATUS_LABELS)) expect(pistas['estados-pago'].que).toContain(e)
  })
})

it('los textos caben, en tuteo y sin rayas', () => comprobarTextos([...textosDe(AYUDA_CLIENTE), ...cadenas(pistas['formas-pago'].aqui)]))

describe('explicadores', () => {
  it('cono: cada respuesta estrecha el rango y nunca se sale de él', () => {
    for (const a of [0, 1, 2]) for (const b of [0, 1]) {
      const e = escalones({ catalogo: a, inventario: b })
      expect(e).toHaveLength(3)
      expect(anchoPct(e[0])).toBe(100)
      for (let i = 1; i < 3; i++) {
        expect(anchoPct(e[i]), `${a}${b}`).toBeLessThan(anchoPct(e[i - 1]))
        expect(e[i][0]).toBeGreaterThanOrEqual(0)
        expect(e[i][1]).toBeLessThanOrEqual(1)
      }
    }
  })

  it('cupos: lo que pasa de lo incluido sale aparte', () => {
    const { reuniones, rondasDeCambios } = CUPOS_POR_DEFECTO
    expect(contar(0, 0)).toEqual({ reuniones, rondas: rondasDeCambios, extras: 0 })
    expect(contar(reuniones, rondasDeCambios)).toEqual({ reuniones: 0, rondas: 0, extras: 0 })
    expect(contar(reuniones + 1, rondasDeCambios + 2).extras).toBe(3)
  })
})
