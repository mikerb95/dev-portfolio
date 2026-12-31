// El mismo pago enviado varias veces se cobra una. Cada toque manda la misma
// llave; la puerta deja pasar la primera y a las demás les devuelve el recibo que
// ya existe.
//
// Es un dibujo: no llama a la pasarela ni guarda nada.

import type { Locale } from '../../../i18n/config'
import { taller } from './taller'

const T = {
  es: { pagar: 'Pagar', cobro: 'Cobro', pasa: 'nueva', ya: 'ya cobrada', dice: (n: number) => `${n === 1 ? '1 toque' : `${n} toques`}, 1 cobro`, listo: 'Tócalo las veces que quieras.' },
  en: { pagar: 'Pay', cobro: 'Charge', pasa: 'new', ya: 'already paid', dice: (n: number) => `${n === 1 ? '1 tap' : `${n} taps`}, 1 charge`, listo: 'Tap it as many times as you like.' },
}
const LLAVE = '7f3a'

export function montarRepetido(host: HTMLElement, idioma: Locale): () => void {
  const t = T[idioma]
  const tl = taller()
  host.innerHTML = `<div class="ax-repetido"><div class="re-banco">
      <button type="button" class="re-pagar">${t.pagar}</button>
      <div class="re-via" aria-hidden="true"><i class="re-riel"></i><span class="re-puerta"><svg viewBox="0 0 24 24"><circle cx="8" cy="12" r="4"/><path d="M12 12h9M18 12v3.4"/></svg><b>${LLAVE}</b><em></em></span></div>
      <div class="re-caja" aria-hidden="true"><small>${t.cobro}</small><b>0</b></div>
    </div><p class="re-cuenta" aria-live="polite"></p><p class="ax-dice">${t.listo}</p></div>`
  const via = host.querySelector<HTMLElement>('.re-via')!
  const puerta = host.querySelector<HTMLElement>('.re-puerta')!
  const caja = host.querySelector<HTMLElement>('.re-caja')!
  const cuenta = host.querySelector<HTMLElement>('.re-cuenta')!
  const vistas = new Set<string>()
  let toques = 0
  cuenta.textContent = '\u00a0'

  const llega = (primera: boolean) => {
    if (primera) caja.querySelector('b')!.textContent = String(vistas.size)
    cuenta.textContent = t.dice(toques)
  }

  function enviar() {
    toques++
    // La decisión es esta línea: si la llave ya se vio, no se cobra otra vez.
    const primera = !vistas.has(LLAVE)
    vistas.add(LLAVE)
    if (tl.quieto) return llega(primera)
    const bola = document.createElement('i')
    bola.className = 're-bola'
    via.append(bola)
    const ancho = via.clientWidth
    const meta = primera ? ancho - 14 : ancho * 0.5 - 37
    const vuelo = bola.animate(
      primera
        ? [{ left: '0px', opacity: 0 }, { left: '8px', opacity: 1, offset: 0.12 }, { left: `${meta}px`, opacity: 1, offset: 0.9 }, { left: `${meta}px`, opacity: 0 }]
        : [{ left: '0px', opacity: 0 }, { left: '6px', opacity: 1, offset: 0.1 }, { left: `${meta}px`, opacity: 1, offset: 0.5 }, { left: '0px', opacity: 1, offset: 0.9 }, { left: '0px', opacity: 0 }],
      { duration: primera ? 900 : 1150, easing: 'ease-in-out' }
    )
    tl.luego(primera ? 460 : 560, () => {
      puerta.dataset.dice = primera ? 'pasa' : 'ya'
      puerta.querySelector('em')!.textContent = primera ? t.pasa : t.ya
      // Vuelve con el recibo que ya existía, no con las manos vacías.
      if (!primera) bola.classList.add('recibo')
    })
    tl.luego(primera ? 820 : 640, () => llega(primera))
    vuelo.onfinish = () => bola.remove()
  }

  if (tl.quieto) {
    enviar()
    enviar()
  } else {
    tl.luego(500, enviar)
    tl.luego(1700, enviar)
    tl.luego(2300, enviar)
  }
  let ultimo = 0
  host.querySelector('.re-pagar')!.addEventListener(
    'click',
    () => {
      // Más de unos cuantos por segundo solo taparían la puerta.
      if (performance.now() - ultimo < 140) return
      ultimo = performance.now()
      enviar()
    },
    { signal: tl.signal }
  )
  return () => {
    tl.cerrar()
    via.querySelectorAll('.re-bola').forEach((b) => b.remove())
  }
}
