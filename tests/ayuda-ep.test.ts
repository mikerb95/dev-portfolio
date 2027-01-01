// La ayuda de `/ep`. La leen aprendices que toman decisiones con esas fechas y esos
// montos: además de que cada selector exista, se cuida que cite y no interprete.
import { describe, expect, it } from 'vitest'
import { AYUDA_EP, CONTEXTO_EP } from '../src/data/ayuda/ep'
import { comprobarPistas, comprobarRecorrido, comprobarTextos, existe, fuenteDe, marcas, textosDe } from './ayuda-comun'

const fuente = fuenteDe({ '/ep': ['src/pages/ep.astro', 'src/components/ep/CintaEtapa.astro', 'src/components/ep/AgendaInstructor.astro'] })
const html = fuente('/ep')
const { recorridos, pistas, zonas } = AYUDA_EP

describe('selectores contra el código', () => {
  it.each(recorridos.map((r) => [r.id, r] as const))('%s', (_, r) => comprobarRecorrido(r, fuente))
  it('mapa', () => zonas.forEach((z) => existe(z.selector, html, z.titulo)))
  it('términos', () => comprobarPistas(AYUDA_EP, html, marcas(html, 'PistaEp')))
  it('ninguna ficha queda dentro de lo que el script vuelve a pintar', () => {
    expect(html.slice(html.indexOf('<script'))).not.toMatch(/PistaEp|data-pista/)
  })
})

it('los textos caben, en tuteo y sin rayas', () => comprobarTextos(textosDe(AYUDA_EP)))

it('cita y ubica: no promete, no interpreta la ley ni habla por el SENA', () => {
  for (const t of textosDe(AYUDA_EP)) expect(t, t).not.toMatch(/te garantiz|tienes derecho|legalmente|es ilegal|demand|el SENA (dice|exige|garantiza)/i)
  expect(recorridos.find((r) => r.id === 'ep-pago')!.pasos.at(-1)!.texto).toMatch(/Es una estimación, no una liquidación/)
})

it('el salario mínimo sale con su año, y sin dato no se dice', () => {
  expect(pistas.smmlv.aqui!({ anio: '2026', valor: '$ 1.750.905' })).toBe('En 2026 son $ 1.750.905.')
  expect(html).toContain('minimo.anioFuente')
})

it('no pide la sesión de nadie: es una página abierta', () => {
  expect(CONTEXTO_EP).toMatchObject({ rol: 'visitante', usuario: 'visita' })
})
