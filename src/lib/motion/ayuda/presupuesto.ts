// El presupuesto de error como un tanque: cada caída gasta minutos y, cuando se
// acaba, deja de ser momento de arriesgar. Los minutos salen de
// `computeSloFromCounts`, la función del panel; las caídas son inventadas.

import type { Locale } from '../../../i18n/config'
import { budgetHealth, computeSloFromCounts, formatMinutes } from '../../slo'
import { taller } from './taller'

export const OBJETIVO = 99.5
export const DIAS = 30
/** Una revisión por minuto: así una caída de 40 minutos son 40 fallos exactos. */
const TOTAL = DIAS * 24 * 60
export const CAIDAS = [20, 45, 90] as const
const TOPE = 6

export const estado = (caidas: readonly number[]) => computeSloFromCounts(TOTAL - caidas.reduce((a, b) => a + b, 0), TOTAL, OBJETIVO, DIAS)

const T = {
  es: {
    origen: `Ejemplo: objetivo del ${OBJETIVO.toLocaleString('es-CO')} % en ${DIAS} días`, caida: (m: string) => `Caída de ${m}`, quedan: 'quedan', de: 'de', otra: 'Mes nuevo', grupo: 'Simular caídas', excedido: 'excedido',
    dice: { healthy: 'Hay margen: se puede publicar y probar con calma.', warning: 'Ya se fue más de la mitad. Conviene ir con cuidado.', critical: 'Queda muy poco: solo cambios que arreglen algo.', exhausted: 'Se acabó. Lo siguiente es estabilizar, no publicar.' },
  },
  en: {
    origen: `Example: ${OBJETIVO} % target over ${DIAS} days`, caida: (m: string) => `${m} outage`, quedan: 'left', de: 'of', otra: 'New month', grupo: 'Simulate outages', excedido: 'over budget',
    dice: { healthy: 'There is room: ship and test at ease.', warning: 'More than half is gone. Time to be careful.', critical: 'Very little left: only changes that fix something.', exhausted: 'It ran out. Next comes stability, not shipping.' },
  },
}

export function montarPresupuesto(host: HTMLElement, idioma: Locale): () => void {
  const t = T[idioma]
  const tl = taller()
  let caidas: number[] = []
  host.innerHTML = `<div class="ax-presupuesto"><p class="ax-origen">${t.origen}</p>
    <div class="pr-banco"><div class="pr-tanque" aria-hidden="true"><span class="pr-agua"><svg viewBox="0 0 200 12" preserveAspectRatio="none"><path d="M0 6q12.5-6 25 0t25 0t25 0t25 0t25 0t25 0t25 0t25 0V12H0Z"/></svg></span><i style="--en:50%"></i><i style="--en:80%"></i></div>
    <div class="pr-lectura"><b></b><span></span><ol></ol></div></div>
    <p class="ax-dice" aria-live="polite"></p>
    <div class="ax-fichitas" role="group" aria-label="${t.grupo}">${CAIDAS.map((m) => `<button type="button" data-m="${m}">${t.caida(formatMinutes(m))}</button>`).join('')}<button type="button" data-m="0">${t.otra}</button></div></div>`
  const raiz = host.querySelector<HTMLElement>('.ax-presupuesto')!
  const [cifra, nota] = [host.querySelector('.pr-lectura b')!, host.querySelector('.pr-lectura span')!]
  const lista = host.querySelector('ol')!
  const dice = host.querySelector('.ax-dice')!

  function pintar() {
    const e = estado(caidas)
    const salud = budgetHealth(e)
    raiz.dataset.salud = salud
    raiz.style.setProperty('--nivel', `${e.budgetRemainingPct}%`)
    cifra.textContent = formatMinutes(Math.abs(e.remainingMinutes))
    nota.textContent = e.remainingMinutes < 0 ? t.excedido : `${t.quedan}, ${t.de} ${formatMinutes(e.budgetMinutes)}`
    lista.innerHTML = caidas.map((m, i) => `<li${i === caidas.length - 1 ? ' data-nueva' : ''} style="--w:${m / 9}px">-${formatMinutes(m)}</li>`).join('')
    dice.textContent = t.dice[salud]
  }
  function caer(m: number) {
    if (m === 0 || caidas.length >= TOPE) caidas = []
    if (m > 0) caidas = [...caidas, m]
    pintar()
    if (m > 0 && !tl.quieto) host.querySelector('.pr-tanque')!.animate([{ transform: 'none' }, { transform: 'translateX(-3px)' }, { transform: 'translateX(3px)' }, { transform: 'none' }], { duration: 260 })
  }

  pintar()
  const guion = [20, 90, 45]
  if (tl.quieto) guion.forEach(caer)
  else guion.forEach((m, i) => tl.luego(900 + i * 1500, () => caer(m)))
  host.addEventListener('click', (e) => {
    const b = (e.target as Element).closest<HTMLElement>('[data-m]')
    if (!b) return
    tl.parar()
    caer(Number(b.dataset.m))
  }, { signal: tl.signal })
  return () => tl.cerrar()
}
