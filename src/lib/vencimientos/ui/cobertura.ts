// La tabla de puntos ciegos: enlaza cada pendiente con su casilla y la enciende
// cuando el hueco se tapa. Solo navegador.
import { ICONO_TIPO } from '../iconos'
import { VIGILADO } from '../../../data/vencimientos'
import type { Vigilado } from '../armar'
import { pausarSiNoSeVe, trazo } from './dom'

export function montarCobertura(raiz: HTMLElement): void {
  pausarSiNoSeVe(raiz)
  for (const li of raiz.querySelectorAll<HTMLElement>('[data-apunta]')) {
    const celda = [...raiz.querySelectorAll<HTMLElement>('[data-celda]')].find((c) => c.dataset.celda === li.dataset.apunta)
    if (!celda) continue
    const marcar = (si: boolean) => celda.toggleAttribute('data-senalada', si)
    li.addEventListener('pointerenter', () => marcar(true))
    li.addEventListener('pointerleave', () => marcar(false))
    li.addEventListener('focusin', () => marcar(true))
    li.addEventListener('focusout', () => marcar(false))
  }
}

/** Pasa una casilla a vigilada y corrige la cuenta de arriba. */
export function cubrirCelda(celda: HTMLElement): void {
  if (celda.dataset.cubre === 'cubierto') return
  const que = celda.dataset.celda?.split('|').at(-1) as Vigilado | undefined
  celda.dataset.cubre = 'cubierto'
  celda.setAttribute('data-recien', '')
  if (que) celda.replaceChildren(trazo(ICONO_TIPO[VIGILADO[que].tipo], 15, 1.8))
  const raiz = celda.closest<HTMLElement>('[data-cobertura]')
  const bien = raiz?.querySelector('[data-cb-bien]')
  const total = Number(raiz?.querySelector('[data-cb-total]')?.textContent)
  if (!raiz || !bien || !total) return
  const n = Number(bien.textContent) + 1
  bien.textContent = String(n)
  raiz.querySelector<HTMLElement>('.cb-total')?.style.setProperty('--v', (n / total).toFixed(3))
}
