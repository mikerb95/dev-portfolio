// El avance guardado en este navegador y el contexto que dejó el servidor.
// Solo navegador.

import type { ContextoAyuda } from '../../../data/ayuda/tipos'
import { claveEstado, leerEstado, type Estado } from '../estado'

export function leerContexto(): ContextoAyuda | null {
  try {
    const crudo = document.getElementById('ayuda-contexto')?.textContent
    return crudo ? (JSON.parse(crudo) as ContextoAyuda) : null
  } catch {
    return null
  }
}

export type Almacen = {
  leer: () => Estado
  guardar: (e: Estado) => void
  alCambiar: (fn: () => void) => void
}

let unico: Almacen | null = null

export function almacen(c: ContextoAyuda): Almacen {
  if (unico) return unico
  const clave = claveEstado(c.superficie, c.usuario)
  const oyentes = new Set<() => void>()
  let memoria: Estado | null = null

  // Leer `localStorage` puede lanzar (cookies bloqueadas): en ese caso el avance
  // dura lo que la página, y la ayuda funciona igual.
  const caja = (): Storage | null => {
    try {
      return c.efimero ? sessionStorage : localStorage
    } catch {
      return null
    }
  }

  const leer = () => {
    if (!memoria) {
      let crudo: string | null = null
      try {
        crudo = caja()?.getItem(clave) ?? null
      } catch {
        /* sin almacenamiento */
      }
      memoria = leerEstado(crudo, Date.now())
    }
    return memoria
  }

  window.addEventListener('storage', (e) => {
    if (e.key !== clave) return
    memoria = null
    oyentes.forEach((fn) => fn())
  })

  unico = {
    leer,
    guardar(e) {
      memoria = e
      try {
        caja()?.setItem(clave, JSON.stringify(e))
      } catch {
        /* queda en memoria */
      }
      oyentes.forEach((fn) => fn())
    },
    alCambiar: (fn) => void oyentes.add(fn),
  }
  return unico
}
