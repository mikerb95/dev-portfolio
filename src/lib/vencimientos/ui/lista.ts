// Filtrar la lista moviendo los renglones a su nuevo sitio, no cambiándolos de
// golpe: así se ve qué se fue y qué subió. Solo navegador.
import { reducido } from './dom'

export function montarLista(raiz: HTMLElement): void {
  const filas = [...raiz.querySelectorAll<HTMLElement>('.ls-fila')]
  const filtros = [...raiz.querySelectorAll<HTMLButtonElement>('[data-filtro]')]
  const mas = raiz.querySelector<HTMLButtonElement>('[data-mas]')
  let filtro = 'todo'
  let abierta = false

  function aplicar() {
    const antes = new Map(filas.filter((f) => !f.hidden).map((f) => [f, f.offsetTop]))
    for (const f of filas) f.hidden = filtro === 'todo' ? !abierta && 'resto' in f.dataset : f.dataset.tipo !== filtro
    if (mas) mas.hidden = abierta || filtro !== 'todo'
    for (const b of filtros) b.setAttribute('aria-pressed', String(b.dataset.filtro === filtro))
    if (reducido()) return
    let nuevas = 0
    for (const f of filas) {
      if (f.hidden) continue
      const y = antes.get(f)
      if (y == null) f.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 320, delay: Math.min(nuevas++ * 22, 260), fill: 'backwards', easing: 'cubic-bezier(.22,1,.36,1)' })
      else if (y !== f.offsetTop) f.animate([{ transform: `translateY(${y - f.offsetTop}px)` }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.22,1,.36,1)' })
    }
  }

  for (const b of filtros) b.addEventListener('click', () => { filtro = b.dataset.filtro === filtro ? 'todo' : (b.dataset.filtro ?? 'todo'); aplicar() })
  mas?.addEventListener('click', () => {
    abierta = true
    aplicar()
    // El botón desaparece: el foco pasa al primer renglón que trajo.
    filas.find((f) => 'resto' in f.dataset)?.querySelector<HTMLElement>('button')?.focus({ preventScroll: true })
  })
}
