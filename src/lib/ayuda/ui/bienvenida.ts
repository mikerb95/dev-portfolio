// Comportamiento de la tarjeta de bienvenida (PrimerosPasos.astro). Qué se ve lo
// decide el script en línea de la tarjeta; aquí van la escena, el cierre y el
// repintado cuando se termina un recorrido sin salir de la página.
//
// Solo navegador.

import { almacen, leerContexto } from './almacen'

declare global {
  interface Window {
    cbmBienvenida?: () => void
  }
}

const t = document.getElementById('bienvenida')
const c = leerContexto()
if (t && c) {
  almacen(c).alCambiar(() => window.cbmBienvenida?.())

  t.addEventListener('click', (e) => {
    if (!(e.target as Element).closest('[data-bv-cerrar]')) return
    try {
      ;(c.efimero ? sessionStorage : localStorage).setItem(`${t.dataset.clave}:tarjeta`, 'no')
    } catch {
      /* se vuelve a ofrecer en la próxima visita */
    }
    t.hidden = true
    // Se dice dónde quedó la ayuda, a la vista y para lector de pantalla.
    const boton = document.querySelector<HTMLElement>('.ayuda-boton')
    boton?.setAttribute('data-senalado', '')
    boton?.focus({ preventScroll: true })
    window.setTimeout(() => boton?.removeAttribute('data-senalado'), 2400)
    window.portalAnnounce?.('Listo. Cuando quieras, el botón Ayuda está arriba.')
  })

  const escena = t.querySelector<HTMLElement>('[data-bv-escena]')
  if (escena && !t.hidden && t.dataset.modo === 'pregunta') {
    import('../../motion/ayuda/escenas').then((m) => m.montarEscena(escena, 'panorama')).catch(() => {})
  }
}
