// De lo que se cobra a lo que entra a la cuenta. Calcula `computeCuentaCobro`,
// la misma función del documento, con las tarifas por defecto del código; las
// que valen en el panel son las de Ajustes, y la ficha lo dice.

import { CONFIG_DEFAULT, computeCuentaCobro, type ConceptoId, type CuentaCobroConfig } from '../../cuentas-cobro'
import { alElegir, taller } from './taller'

export const BRUTO_EJEMPLO = 200_000_000
/** Un ReteICA inventado: por defecto está en cero, porque depende del municipio. */
export const CONFIG_EJEMPLO: CuentaCobroConfig = {
  ...CONFIG_DEFAULT,
  conceptos: CONFIG_DEFAULT.conceptos.map((c) => (c.id === 'reteica' ? { ...c, rateDeclarante: 0.00966, rateNoDeclarante: 0.00966 } : c)),
}
export const calcular = (sel: readonly ConceptoId[]) => computeCuentaCobro([{ description: 'Ejemplo', quantity: 1, unitCents: BRUTO_EJEMPLO }], sel, CONFIG_EJEMPLO)

const pesos = (cents: number) => `$${Math.round(cents / 100).toLocaleString('es-CO')}`
const tarifa = (r: number) => (r < 0.02 ? `${(r * 1000).toLocaleString('es-CO')} por mil` : `${Math.round(r * 100)} %`)

const DICE: Record<string, string> = {
  bruto: 'El bruto es lo que cobras y lo que dice el documento.',
  honorarios: 'El cliente la paga a la DIAN a tu nombre: se descuenta de tu declaración de renta.',
  servicios: 'Igual que la de honorarios, con la tarifa de servicios generales.',
  reteica: 'Va al municipio. La tarifa cambia según la ciudad y la actividad.',
  neto: 'El neto es lo que llega a tu cuenta. Es informativo: no cambia lo que cobras.',
}

export function montarRetencion(host: HTMLElement): () => void {
  const tl = taller()
  let sel: ConceptoId[] = []
  host.innerHTML = `<div class="ax-retencion"><p class="ax-origen">Ejemplo de ${pesos(BRUTO_EJEMPLO)}. Tus tarifas salen de Ajustes.</p>
    <div class="rt-barra" aria-hidden="true"></div>
    <ul class="rt-cuentas"></ul>
    <p class="ax-dice" aria-live="polite"></p>
    <div class="ax-fichitas" role="group" aria-label="Retenciones del ejemplo">
      <button type="button" data-c="honorarios">Honorarios</button><button type="button" data-c="servicios">Servicios</button><button type="button" data-c="reteica">ReteICA</button>
    </div></div>`
  const barra = host.querySelector<HTMLElement>('.rt-barra')!
  const cuentas = host.querySelector<HTMLElement>('.rt-cuentas')!
  const dice = host.querySelector<HTMLElement>('.ax-dice')!
  barra.innerHTML = '<i data-p="neto"></i><i data-p="honorarios"></i><i data-p="servicios"></i><i data-p="reteica"></i>'

  function mirar(p: string) {
    dice.textContent = DICE[p]
    host.querySelectorAll<HTMLElement>('[data-p]').forEach((e) => e.toggleAttribute('data-mira', e.dataset.p === p || p === 'bruto'))
  }
  function pintar() {
    const c = calcular(sel)
    const val = (id: string) => c.retentions.find((r) => r.id === id)?.valueCents ?? 0
    barra.querySelectorAll<HTMLElement>('i').forEach((i) => {
      const v = i.dataset.p === 'neto' ? c.netCents : val(i.dataset.p!)
      i.style.flexGrow = String(v / c.totalCents)
      i.toggleAttribute('data-hay', v > 0)
    })
    cuentas.innerHTML =
      `<li data-p="bruto" tabindex="0"><span>Cobras (bruto)</span><b>${pesos(c.totalCents)}</b></li>` +
      c.retentions.map((r) => `<li data-p="${r.id}" tabindex="0"><span>${r.labelCorto}, ${tarifa(r.rate)}</span><b>-${pesos(r.valueCents)}</b></li>`).join('') +
      `<li data-p="neto" tabindex="0"><span>Recibes (neto)</span><b>${pesos(c.netCents)}</b></li>`
    host.querySelectorAll<HTMLElement>('[data-c]').forEach((b) => b.setAttribute('aria-pressed', String(sel.includes(b.dataset.c as ConceptoId))))
  }
  function alternar(id: ConceptoId) {
    if (sel.includes(id)) sel = sel.filter((x) => x !== id)
    // Un mismo cobro es de honorarios o de servicios, no de los dos.
    else sel = [...sel.filter((x) => (id === 'reteica' ? true : x === 'reteica')), id].sort((a, b) => Number(a === 'reteica') - Number(b === 'reteica'))
    pintar()
    mirar(sel.includes(id) ? id : 'neto')
  }

  pintar()
  mirar('bruto')
  if (tl.quieto) {
    alternar('honorarios')
    mirar('neto')
  } else {
    tl.luego(900, () => alternar('honorarios'))
    tl.luego(2500, () => alternar('reteica'))
    tl.luego(4100, () => mirar('neto'))
  }
  host.addEventListener('click', (e) => {
    const b = (e.target as Element).closest<HTMLElement>('[data-c]')
    if (!b) return
    tl.parar()
    alternar(b.dataset.c as ConceptoId)
  }, { signal: tl.signal })
  alElegir(host, '[data-p]', tl, (e) => {
    tl.parar()
    mirar(e.dataset.p!)
  })
  return () => tl.cerrar()
}
