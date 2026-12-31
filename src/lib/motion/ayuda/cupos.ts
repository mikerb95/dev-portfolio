// Qué pasa cuando se acaba lo incluido: las primeras reuniones y rondas ocupan su
// cupo y la que sigue sale como adicional. Quien cuenta es `consumoDeCupos`, la
// misma función del panel.

import { CUPOS_POR_DEFECTO } from '../../../data/cotiza'
import { consumoDeCupos } from '../../cotiza/motor'
import { taller } from './taller'

const TOPE_EXTRAS = 4

export function contar(reuniones: number, rondas: number) {
  const c = consumoDeCupos(CUPOS_POR_DEFECTO, { reuniones: Array(reuniones).fill(CUPOS_POR_DEFECTO.minutosPorReunion), rondasPorEntregable: [rondas] })
  return { reuniones: c.reuniones.restantes, rondas: c.rondas[0].restantes, extras: c.excedentes.length }
}

const quedan = (n: number, una: string, varias: string) => `${n === 0 ? 'ninguna' : n} ${n === 1 ? una : varias}`

export function montarCupos(host: HTMLElement): () => void {
  const tl = taller()
  const uso = { reunion: 0, ronda: 0 }
  const cupo = { reunion: CUPOS_POR_DEFECTO.reuniones, ronda: CUPOS_POR_DEFECTO.rondasDeCambios }
  const fila = (id: 'reunion' | 'ronda', nombre: string) => `<div class="cu-fila" data-fila="${id}"><span>${nombre}</span><span class="cu-huecos">${'<i></i>'.repeat(cupo[id])}</span>
    <button type="button" data-usar="${id}">${id === 'reunion' ? 'Pedir una' : 'Pedir una'}<span class="ay-solo-voz"> ${nombre.toLowerCase()}</span></button></div>`
  host.innerHTML = `<div class="ax-cupos"><div class="cu-incluido"><small>Incluido en el precio</small>${fila('reunion', 'Reuniones')}${fila('ronda', 'Rondas de cambios')}</div>
    <div class="cu-aparte"><small>Se cotiza aparte</small><span class="cu-extras"></span></div>
    <p class="ax-dice" aria-live="polite"></p></div>`
  const dice = host.querySelector<HTMLElement>('.ax-dice')!
  const extras = host.querySelector<HTMLElement>('.cu-extras')!
  const raiz = host.querySelector<HTMLElement>('.ax-cupos')!

  function decir(aparte: boolean) {
    const c = contar(uso.reunion, uso.ronda)
    dice.textContent = aparte
      ? 'Ya no cabe en lo incluido: lleva su propio precio y no se empieza sin aprobación.'
      : `Quedan ${quedan(c.reuniones, 'reunión', 'reuniones')} y ${quedan(c.rondas, 'ronda', 'rondas')} sin costo extra.`
  }

  function usar(id: 'reunion' | 'ronda') {
    if (contar(uso.reunion, uso.ronda).extras >= TOPE_EXTRAS) reiniciar()
    const antes = contar(uso.reunion, uso.ronda).extras
    uso[id]++
    const aparte = contar(uso.reunion, uso.ronda).extras > antes
    const meta = aparte ? extras.appendChild(document.createElement('i')) : host.querySelectorAll<HTMLElement>(`[data-fila="${id}"] i`)[uso[id] - 1]
    if (aparte) meta.className = 'cu-extra'
    meta.dataset.lleno = id
    decir(aparte)
    raiz.toggleAttribute('data-aparte', aparte)
    if (tl.quieto) return
    const de = host.querySelector<HTMLElement>(`[data-usar="${id}"]`)!.getBoundingClientRect()
    const a = meta.getBoundingClientRect()
    meta.animate(
      [
        { transform: `translate(${de.left + de.width / 2 - a.left - a.width / 2}px, ${de.top + de.height / 2 - a.top - a.height / 2}px) scale(.5)`, opacity: 0 },
        { opacity: 1, offset: 0.25 },
        { transform: 'scale(1.18)', offset: 0.82 },
        { transform: 'none' },
      ],
      { duration: 620, easing: 'cubic-bezier(.3, .7, .2, 1)' }
    )
  }
  function reiniciar() {
    uso.reunion = uso.ronda = 0
    extras.replaceChildren()
    host.querySelectorAll<HTMLElement>('.cu-huecos i').forEach((i) => delete i.dataset.lleno)
    raiz.removeAttribute('data-aparte')
  }

  decir(false)
  const guion: ('reunion' | 'ronda')[] = ['reunion', 'ronda', 'reunion', 'reunion']
  if (tl.quieto) guion.forEach(usar)
  else guion.forEach((g, i) => tl.luego(700 + i * 1050, () => usar(g)))
  host.addEventListener('click', (e) => {
    const b = (e.target as Element).closest<HTMLElement>('[data-usar]')
    if (!b) return
    tl.parar()
    usar(b.dataset.usar as 'reunion' | 'ronda')
  }, { signal: tl.signal })
  return () => tl.cerrar()
}
