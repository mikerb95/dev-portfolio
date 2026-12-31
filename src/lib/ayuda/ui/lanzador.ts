// Lo único de la ayuda que carga en todas las páginas. Escucha, y descarga el
// resto solo cuando alguien lo pide: quien nunca abre la ayuda no la paga.
//
// Fail-open: cada descarga que falla deja la página exactamente como estaba.
// Solo navegador.

import type { ContextoAyuda } from '../../../data/ayuda/tipos'
import { almacen, leerContexto } from './almacen'

const c = leerContexto()
if (c) montar(c)

function montar(c: ContextoAyuda) {
  const alm = almacen(c)
  const quieto = (e: unknown) => console.warn('[ayuda] no se pudo cargar', e)

  const abrirCentro = (origen: HTMLElement | null) =>
    import('./centro').then((m) => m.abrirCentro(c, origen)).catch(quieto)
  const empezar = (id: string) =>
    import('./recorrido').then((m) => m.motorRecorridos(c)).then((r) => r.iniciar(id)).catch(quieto)

  // La primera señal de interés por un término trae las fichas, y ese mismo
  // gesto se repite sobre ellas: la persona no nota que faltaban.
  const primera = (e: Event) => {
    const el = e.target instanceof Element ? e.target.closest<HTMLElement>('[data-pista]') : null
    if (!el) return
    soltar()
    import('./pistas')
      .then((m) => m.montarPistas(c, { el, tipo: e.type, puntero: e instanceof PointerEvent ? e.pointerType : '' }))
      .catch((err) => {
        quieto(err)
        escuchar()
      })
  }
  const GESTOS = ['pointerover', 'focusin', 'click'] as const
  const escuchar = () => GESTOS.forEach((g) => document.addEventListener(g, primera))
  const soltar = () => GESTOS.forEach((g) => document.removeEventListener(g, primera))
  escuchar()

  if (c.soloPistas) return

  document.addEventListener('click', (e) => {
    if (!(e.target instanceof Element)) return
    const abrir = e.target.closest<HTMLElement>('[data-ayuda-abrir]')
    if (abrir) {
      // El enlace del pie lleva a /contact si esto no llegó a cargar.
      e.preventDefault()
      void abrirCentro(abrir)
      return
    }
    const ir = e.target.closest<HTMLElement>('[data-ayuda-empezar]')
    if (ir?.dataset.ayudaEmpezar) void empezar(ir.dataset.ayudaEmpezar)
  })

  document.addEventListener('keydown', (e) => {
    if (e.key !== '?' || e.ctrlKey || e.metaKey || e.altKey) return
    const t = e.target as HTMLElement | null
    if (t?.closest('input, textarea, select, [contenteditable]') || document.querySelector('dialog[open]')) return
    e.preventDefault()
    void abrirCentro(t)
  })

  const e = alm.leer()
  if (e.activa || e.reciente) import('./recorrido').then((m) => m.motorRecorridos(c)).catch(quieto)
}
