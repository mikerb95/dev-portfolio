// Costos en otras monedas y con otros plazos se vuelven un solo mes, y lo que
// queda es el margen. Convierten las funciones del panel (money.ts y pnl.ts);
// los servicios, las tasas y el ingreso son inventados.

import { fmtMoney, monthlyEquivalent, toBaseUSD, type Rates } from '../../money'
import { monthlyCostUSD } from '../../pnl'
import { alElegir, taller } from './taller'

export const TASAS_EJEMPLO: Rates = { USD: 1, COP: 4000, EUR: 0.8 }
export const INGRESO_EJEMPLO = 100
export const COSTOS_EJEMPLO = [
  { nombre: 'Dominio', cost: 60, currency: 'USD', billingCycle: 'annual', plazo: 'al año', cuentas: 'entre 12 meses' },
  { nombre: 'Servidor', cost: 80_000, currency: 'COP', billingCycle: 'monthly', plazo: 'al mes', cuentas: 'ya es mensual' },
  { nombre: 'Correo', cost: 36, currency: 'EUR', billingCycle: 'quarterly', plazo: 'cada 3 meses', cuentas: 'entre 3 meses' },
] as const

export const mensualUSD = (s: (typeof COSTOS_EJEMPLO)[number]) => toBaseUSD(monthlyEquivalent(s.cost, s.billingCycle), s.currency, TASAS_EJEMPLO)!
export const totalUSD = () => monthlyCostUSD([...COSTOS_EJEMPLO], TASAS_EJEMPLO).total

export function montarMargen(host: HTMLElement): () => void {
  const tl = taller()
  const queda = INGRESO_EJEMPLO - totalUSD()
  host.innerHTML = `<div class="ax-margen"><p class="ax-origen">Ejemplo con tasas inventadas</p>
    <div class="mg-banco"><ul>${COSTOS_EJEMPLO.map(
      (s, i) => `<li data-i="${i}" tabindex="0"><b>${s.nombre}</b><span>${fmtMoney(s.cost, s.currency, 0)} ${s.plazo}</span><em>${fmtMoney(mensualUSD(s), 'USD', 0)} al mes</em></li>`
    ).join('')}</ul>
    <div class="mg-columna" aria-hidden="true"><i class="mg-queda"><b>${queda} %</b></i>${COSTOS_EJEMPLO.map((s, i) => `<i data-i="${i}" style="--alto:${(mensualUSD(s) / INGRESO_EJEMPLO) * 100}%"></i>`).join('')}</div></div>
    <p class="ax-dice" aria-live="polite"></p></div>`
  const raiz = host.querySelector<HTMLElement>('.ax-margen')!
  const dice = host.querySelector<HTMLElement>('.ax-dice')!

  function convertir(i: number) {
    const s = COSTOS_EJEMPLO[i]
    host.querySelectorAll<HTMLElement>(`[data-i="${i}"]`).forEach((e) => (e.dataset.listo = ''))
    host.querySelectorAll<HTMLElement>('[data-i]').forEach((e) => e.toggleAttribute('data-mira', Number(e.dataset.i) === i))
    const mes = monthlyEquivalent(s.cost, s.billingCycle)
    const cambio = s.currency === 'USD' ? '' : ` y a la tasa de ${TASAS_EJEMPLO[s.currency].toLocaleString('es-CO')} ${s.currency} por dólar`
    dice.textContent = `${s.nombre}: ${s.cuentas} da ${fmtMoney(mes, s.currency, 0)}${cambio}${cambio ? `, ${fmtMoney(mensualUSD(s), 'USD', 0)}` : ''}.`
  }
  function cerrar() {
    host.querySelectorAll<HTMLElement>('[data-i]').forEach((e) => {
      e.dataset.listo = ''
      e.removeAttribute('data-mira')
    })
    raiz.dataset.fin = ''
    dice.textContent = `De ${fmtMoney(INGRESO_EJEMPLO, 'USD', 0)} que entran salen ${fmtMoney(totalUSD(), 'USD', 0)}: el margen es lo que queda.`
  }

  if (tl.quieto) cerrar()
  else {
    dice.textContent = '\u00a0'
    COSTOS_EJEMPLO.forEach((_, i) => tl.luego(500 + i * 1500, () => convertir(i)))
    tl.luego(500 + COSTOS_EJEMPLO.length * 1500, cerrar)
  }
  alElegir(host, 'li[data-i]', tl, (e) => {
    tl.parar()
    cerrar()
    convertir(Number(e.dataset.i))
  })
  host.addEventListener('pointerleave', () => raiz.hasAttribute('data-fin') && cerrar(), { signal: tl.signal })
  return () => tl.cerrar()
}
