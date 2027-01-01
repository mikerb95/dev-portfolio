// Lo único de la ayuda que carga en todas las páginas. Escucha, y descarga el
// resto solo cuando alguien lo pide: quien nunca abre la ayuda no la paga.
//
// Fail-open: cada descarga que falla deja la página exactamente como estaba.
// Solo navegador.

import type { ContextoAyuda } from '../../../data/ayuda/tipos'
import { almacen, leerContexto } from './almacen'
import type { Gesto } from './pistas'

const c = leerContexto()
if (c) montar(c)

function montar(c: ContextoAyuda) {
  const alm = almacen(c)
  const quieto = (e: unknown) => console.warn('[ayuda] no se pudo cargar', e)

  const abrirCentro = (origen: HTMLElement | null) =>
    import('./centro').then((m) => m.abrirCentro(c, origen)).catch(quieto)
  const empezar = (id: string) =>
    import('./recorrido').then((m) => m.motorRecorridos(c)).then((r) => r.iniciar(id)).catch(quieto)
  const abrirMapa = (origen: HTMLElement) =>
    import('./mapa').then((m) => m.abrirMapa(c, origen)).catch(quieto)

  // La primera señal de interés por un término trae las fichas, y el último
  // gesto se repite sobre ellas: la persona no nota que faltaban. El último y no
  // el primero, porque un toque llega en tres partes (pasar, enfocar, tocar) y la
  // que cuenta es la final, que ocurre con la descarga ya en marcha.
  let gesto: Gesto | null = null
  const anotar = (e: Event) => {
    const el = e.target instanceof Element ? e.target.closest<HTMLElement>('.pista[data-pista]') : null
    // Con el ratón cuenta moverse, no quedar encima: ver el porqué en pistas.ts.
    if (!el || (e.type === 'pointerover' && (e as PointerEvent).pointerType === 'mouse')) return
    const cargando = gesto !== null
    gesto = { el, tipo: e.type, puntero: e instanceof PointerEvent ? e.pointerType : '' }
    if (cargando) return
    import('./pistas')
      .then((m) => m.montarPistas(c, () => gesto))
      .then(() => GESTOS.forEach((g) => document.removeEventListener(g, anotar)))
      .catch((err) => {
        gesto = null
        quieto(err)
      })
  }
  const GESTOS = ['pointerover', 'pointermove', 'focusin', 'click'] as const
  GESTOS.forEach((g) => document.addEventListener(g, anotar, { passive: g === 'pointermove' }))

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
    const mapa = e.target.closest<HTMLElement>('[data-ayuda-mapa]')
    if (mapa) return void abrirMapa(mapa)
    const ir = e.target.closest<HTMLElement>('[data-ayuda-empezar]')
    if (ir?.dataset.ayudaEmpezar) void empezar(ir.dataset.ayudaEmpezar)
  })

  document.addEventListener('keydown', (e) => {
    if (e.key !== '?' || e.ctrlKey || e.metaKey || e.altKey) return
    const t = e.target as HTMLElement | null
    if (t?.closest('input, textarea, select, [contenteditable]') || document.querySelector('dialog[open]')) return
    e.preventDefault()
    // Sin recorridos, la tecla hace lo mismo que el botón de la página: el mapa.
    const mapa = document.querySelector('[data-ayuda-abrir]') ? null : document.querySelector<HTMLElement>('[data-ayuda-mapa]')
    void (mapa ? abrirMapa(mapa) : abrirCentro(t))
  })

  // `?guia=<id>` abre un recorrido desde un enlace: el buscador del panel, el
  // asistente, la wiki. Se quita de la dirección para que recargar no lo repita,
  // pero solo cuando ya arrancó: antes, una recarga a media descarga lo perdía.
  const pedido = new URL(location.href).searchParams.get('guia')
  if (pedido) {
    return void empezar(pedido).then(() => {
      const url = new URL(location.href)
      url.searchParams.delete('guia')
      history.replaceState(history.state, '', url)
    })
  }

  const e = alm.leer()
  if (e.activa || e.reciente) import('./recorrido').then((m) => m.motorRecorridos(c)).catch(quieto)
}
