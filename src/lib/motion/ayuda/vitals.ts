// Una página en miniatura que carga, salta y responde: cada medida es un
// instante de esa película. Los límites de "bueno" son los de THRESHOLDS, los
// mismos con que se califican las visitas reales.

import type { Locale } from '../../../i18n/config'
import { THRESHOLDS, formatVital, type VitalMetric } from '../../vitals'
import { taller } from './taller'

export const INSTANTES = ['LCP', 'INP', 'CLS'] as const satisfies readonly VitalMetric[]
type Instante = (typeof INSTANTES)[number]
export const limite = (m: Instante, idioma: Locale) => {
  const v = THRESHOLDS[m][0]
  if (m === 'LCP') return `${(v / 1000).toLocaleString(idioma === 'en' ? 'en-US' : 'es-CO')} s`
  return m === 'INP' ? formatVital(m, v) : v.toLocaleString(idioma === 'en' ? 'en-US' : 'es-CO')
}

const T = {
  es: {
    grupo: 'Qué mide cada una', comprar: 'Comprar', aviso: 'Aviso',
    dice: { LCP: 'Cuánto tarda en verse lo más grande de la pantalla.', INP: 'Cuánto tarda la página en reaccionar cuando la tocas.', CLS: 'Cuánto se corre lo que ya estabas leyendo o por tocar.' },
    bueno: (s: string) => `Bueno: hasta ${s}.`,
  },
  en: {
    grupo: 'What each one measures', comprar: 'Buy', aviso: 'Notice',
    dice: { LCP: 'How long the biggest thing on screen takes to show up.', INP: 'How long the page takes to react when you tap it.', CLS: 'How much things shift while you read or are about to tap.' },
    bueno: (s: string) => `Good: up to ${s}.`,
  },
}

export function montarVitals(host: HTMLElement, idioma: Locale): () => void {
  const t = T[idioma]
  const tl = taller()
  host.innerHTML = `<div class="ax-vitals"><div class="vt-pagina" aria-hidden="true"><div class="vt-barra"><i></i><i></i><i></i></div>
      <div class="vt-cuerpo"><span class="vt-anuncio">${t.aviso}</span><span class="vt-foto"><svg viewBox="0 0 60 34"><circle cx="16" cy="11" r="4.5"/><path d="M4 30l15-13 9 8 10-11 18 16z"/></svg></span>
        <span class="vt-r r1"></span><span class="vt-r r2"></span><span class="vt-boton">${t.comprar}</span><svg class="vt-mano" viewBox="0 0 20 24"><path d="M3 2l0 15 4-3.5 2.6 6 3-1.3-2.6-5.9 5.4-.4z"/></svg></div>
      <div class="vt-reloj"><i></i></div></div>
    <p class="ax-dice" aria-live="polite"></p>
    <div class="ax-fichitas" role="group" aria-label="${t.grupo}">${INSTANTES.map((m) => `<button type="button" data-m="${m}">${m}</button>`).join('')}</div></div>`
  const pagina = host.querySelector<HTMLElement>('.vt-pagina')!
  const dice = host.querySelector('.ax-dice')!

  function ver(m: Instante) {
    // Sacar y volver a poner el atributo reinicia la película de ese instante.
    pagina.removeAttribute('data-m')
    void pagina.offsetWidth
    pagina.dataset.m = m
    dice.textContent = `${t.dice[m]} ${t.bueno(limite(m, idioma))}`
    host.querySelectorAll<HTMLElement>('[data-m]').forEach((b) => b !== pagina && b.setAttribute('aria-pressed', String(b.dataset.m === m)))
  }
  ver('LCP')
  if (!tl.quieto) INSTANTES.slice(1).forEach((m, i) => tl.luego(3800 * (i + 1), () => ver(m)))
  host.addEventListener('click', (e) => {
    const b = (e.target as Element).closest<HTMLElement>('button[data-m]')
    if (!b) return
    tl.parar()
    ver(b.dataset.m as Instante)
  }, { signal: tl.signal })
  return () => tl.cerrar()
}
