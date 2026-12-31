// Qué mide el «mutation score»: se daña el código a propósito y se mira si
// alguna prueba protesta. Aquí se dañan y se prueban de verdad tres versiones de
// una función de una línea; el porcentaje es el de esa cuenta.

import type { Locale } from '../../../i18n/config'
import { taller } from './taller'

export type Regla = (total: number) => boolean

/** La función sana y sus tres daños. */
export const ORIGINAL: Regla = (total) => total > 0
export const MUTANTES: readonly { codigo: string; regla: Regla }[] = [
  { codigo: 'total < 0', regla: (total) => total < 0 },
  { codigo: 'true', regla: () => true },
  { codigo: 'total >= 0', regla: (total) => total >= 0 },
]
/** Los casos que se prueban. El último es el que casi siempre se olvida. */
export const CASOS = [100, -5, 0] as const

/** Un mutante cae si en algún caso responde distinto que la función sana. */
export const cae = (regla: Regla, casos: readonly number[]): boolean => casos.some((c) => regla(c) !== ORIGINAL(c))

const T = {
  es: {
    sana: 'El código', codigo: 'cobrar si total > 0', danos: 'Lo daño de tres formas', pruebas: 'Mis pruebas', cobra: 'cobra', noCobra: 'no cobra',
    cae: 'lo detectan', vive: 'nadie se entera',
    falta: 'Un daño pasó sin que nadie se diera cuenta. Suma la prueba del cero.',
    todo: 'Con la prueba del cero, los tres daños se detectan.',
    puntaje: (n: number, de: number) => `${n} de ${de} detectados: ${Math.round((n / de) * 100)}%`,
  },
  en: {
    sana: 'The code', codigo: 'charge if total > 0', danos: 'I break it three ways', pruebas: 'My tests', cobra: 'charges', noCobra: 'no charge',
    cae: 'caught', vive: 'nobody notices',
    falta: 'One break went unnoticed. Add the test for zero.',
    todo: 'With the test for zero, all three breaks are caught.',
    puntaje: (n: number, de: number) => `${n} of ${de} caught: ${Math.round((n / de) * 100)}%`,
  },
}

export function montarMutante(host: HTMLElement, idioma: Locale): () => void {
  const t = T[idioma]
  const tl = taller()
  const esc = (s: string) => s.replace(/</g, '&lt;').replace(/>/g, '&gt;')
  host.innerHTML = `<div class="ax-mutante">
    <p class="mu-rotulo">${t.sana}</p><code class="mu-codigo">${esc(t.codigo)}</code>
    <p class="mu-rotulo">${t.danos}</p>
    <ul class="mu-mutantes">${MUTANTES.map((m, i) => `<li data-m="${i}"><code>${esc(m.codigo)}</code><span></span></li>`).join('')}</ul>
    <p class="mu-rotulo">${t.pruebas}</p>
    <div class="mu-casos">${CASOS.map((c, i) => `<button type="button" data-c="${i}" aria-pressed="${i < 2}"><b>${c}</b> ${ORIGINAL(c) ? t.cobra : t.noCobra}</button>`).join('')}</div>
    <p class="mu-puntaje"></p><p class="ax-dice" aria-live="polite"></p></div>`
  const filas = [...host.querySelectorAll<HTMLElement>('[data-m]')]
  const casos = [...host.querySelectorAll<HTMLElement>('[data-c]')]
  const raiz = host.querySelector<HTMLElement>('.ax-mutante')!
  const puntaje = host.querySelector<HTMLElement>('.mu-puntaje')!
  const dice = host.querySelector<HTMLElement>('.ax-dice')!
  const activos = () => CASOS.filter((_, i) => casos[i].getAttribute('aria-pressed') === 'true')

  function juzgar(i: number) {
    const cayo = cae(MUTANTES[i].regla, activos())
    filas[i].dataset.estado = cayo ? 'cae' : 'vive'
    filas[i].querySelector('span')!.textContent = cayo ? t.cae : t.vive
  }
  function correr() {
    tl.parar()
    const cierre = () => {
      raiz.removeAttribute('data-corre')
      const n = MUTANTES.filter((m) => cae(m.regla, activos())).length
      puntaje.textContent = t.puntaje(n, MUTANTES.length)
      dice.textContent = n === MUTANTES.length ? t.todo : t.falta
      raiz.toggleAttribute('data-falta', n < MUTANTES.length && !activos().includes(0))
    }
    if (tl.quieto) {
      MUTANTES.forEach((_, i) => juzgar(i))
      return cierre()
    }
    raiz.setAttribute('data-corre', '')
    filas.forEach((f) => (f.dataset.estado = 'corre'))
    MUTANTES.forEach((_, i) => tl.luego(380 + i * 480, () => juzgar(i)))
    tl.luego(380 + MUTANTES.length * 480, cierre)
  }
  // El alto queda reservado con el resultado puesto: después solo cambia el texto.
  puntaje.textContent = t.puntaje(0, MUTANTES.length)
  dice.textContent = t.falta
  correr()
  host.addEventListener(
    'click',
    (e) => {
      const b = (e.target as Element).closest<HTMLElement>('[data-c]')
      if (!b) return
      const puesto = b.getAttribute('aria-pressed') === 'true'
      if (puesto && activos().length === 1) return
      b.setAttribute('aria-pressed', String(!puesto))
      correr()
    },
    { signal: tl.signal }
  )
  return tl.cerrar
}
