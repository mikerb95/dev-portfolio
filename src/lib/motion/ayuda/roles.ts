// Tres personas y las seis puertas del portal: al elegir una persona se abren
// las que le tocan. Sale de la misma tabla que usan el menú y el botón de pagar
// (src/lib/portal/permisos.ts), así que no puede contar otra cosa.

import { NOMBRE_ROL, PERMISOS, puede, ROLES_PORTAL, type AreaPortal, type RolPortal } from '../../portal/permisos'

export const AREAS: Readonly<Record<AreaPortal, { nombre: string; icono: string }>> = {
  proyecto: { nombre: 'Proyecto', icono: '<path d="M4 18l5-6 4 3 7-9"/><path d="M15 6h5v5"/>' },
  facturas: { nombre: 'Facturas', icono: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/>' },
  pagar: { nombre: 'Pagar', icono: '<rect x="3" y="6" width="18" height="13" rx="2.5"/><path d="M3 10.500h18M7 15h3"/>' },
  mensajes: { nombre: 'Mensajes', icono: '<path d="M4 5h16v11H10l-5 4v-4H4z"/>' },
  documentos: { nombre: 'Documentos', icono: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4"/>' },
  equipo: { nombre: 'Equipo', icono: '<circle cx="9" cy="8" r="3.2"/><path d="M3 19c.6-4 3-5.5 6-5.500s5.4 1.5 6 5.5"/><path d="M16 5.500a3 3 0 0 1 0 5.600M18 14c1.8.7 2.8 2.3 3 5"/>' },
}

const FRASE: Readonly<Record<RolPortal, string>> = {
  owner: 'Entra a todo, y es quien invita a los demás.',
  member: 'Trabaja en el proyecto. Ve las facturas, pero no las paga.',
  billing: 'Lleva las cuentas. No ve mensajes ni documentos.',
}

export function dibujarRoles(rol: RolPortal): string {
  const personas = ROLES_PORTAL.map(
    (r) => `<button type="button" class="ax-persona" data-rol="${r}" aria-pressed="${r === rol}">
      <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8.5" r="3.8"/><path d="M4.5 20c.8-4.7 3.8-6.5 7.5-6.500s6.7 1.8 7.5 6.5"/></svg>${NOMBRE_ROL[r]}</button>`
  ).join('')
  const puertas = (Object.keys(PERMISOS) as AreaPortal[])
    .map(
      (a, i) => `<li class="ax-puerta" data-area="${a}" style="--i:${i}"${puede(rol, a) ? ' data-abierta' : ''}>
      <span class="ax-marco"><svg viewBox="0 0 24 24" aria-hidden="true">${AREAS[a].icono}</svg><i class="ax-hoja" aria-hidden="true"></i></span>
      <span class="ax-nombre">${AREAS[a].nombre}</span><span class="ay-solo-voz">${puede(rol, a) ? ': sí' : ': no'}</span></li>`
    )
    .join('')
  return `<div class="ax-roles"><div class="ax-personas" role="group" aria-label="Compara los roles">${personas}</div><ul class="ax-puertas">${puertas}</ul><p class="ax-frase">${FRASE[rol]}</p></div>`
}

export function montarRoles(host: HTMLElement): () => void {
  const ctl = new AbortController()
  const { signal } = ctl
  // En el diálogo de invitar, el dibujo y el campo «Rol» dicen lo mismo.
  const campo = document.querySelector<HTMLSelectElement>('dialog[open] #inv-role')
  const valido = (v: string | undefined): v is RolPortal => ROLES_PORTAL.includes(v as RolPortal)
  const inicial = valido(campo?.value) ? campo.value : 'owner'
  host.innerHTML = dibujarRoles(inicial)

  const poner = (rol: RolPortal) => {
    host.querySelectorAll<HTMLElement>('.ax-persona').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.rol === rol)))
    host.querySelectorAll<HTMLElement>('.ax-puerta').forEach((p) => {
      const abre = puede(rol, p.dataset.area as AreaPortal)
      p.toggleAttribute('data-abierta', abre)
      p.querySelector('.ay-solo-voz')!.textContent = abre ? ': sí' : ': no'
    })
    host.querySelector('.ax-frase')!.textContent = FRASE[rol]
  }

  // Sin nadie tocándolo pasa una vez por los tres: se entiende que se puede
  // comparar. En cuanto alguien interviene, manda esa persona.
  let vuelta = 0
  const quieto = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const orden = [...ROLES_PORTAL.filter((r) => r !== inicial), inicial]
  const reloj = quieto
    ? undefined
    : window.setInterval(() => {
        poner(orden[vuelta])
        if (++vuelta >= orden.length) window.clearInterval(reloj)
      }, 1900)
  signal.addEventListener('abort', () => window.clearInterval(reloj))

  const elegir = (e: Event) => {
    const b = (e.target as Element).closest<HTMLElement>('.ax-persona')
    if (!b || !valido(b.dataset.rol)) return
    window.clearInterval(reloj)
    poner(b.dataset.rol)
  }
  host.addEventListener('pointerover', elegir, { signal })
  host.addEventListener('focusin', elegir, { signal })
  host.addEventListener('click', elegir, { signal })
  campo?.addEventListener(
    'change',
    () => {
      window.clearInterval(reloj)
      if (valido(campo.value)) poner(campo.value)
    },
    { signal }
  )
  return () => ctl.abort()
}
