// Qué se le puede hacer a cada vencimiento, en orden de utilidad. Módulo PURO:
// lo usan las tarjetas del servidor y las fichas del navegador, para que una
// misma cosa no ofrezca salidas distintas según dónde se la mire.

import { ICONO } from './iconos'
import { dondeSeRenueva } from './rdap'
import type { Estado, Tipo, Vencimiento } from './tipos'

export type Boton = { texto: string; href?: string; accion?: 'consultar' | 'fecha' | 'anotar' | 'probar'; id?: string; icono?: string }

const DONDE: Partial<Record<Tipo, string>> = {
  cobro: 'Abrir la cuenta',
  sitio: 'Ver en Monitoreo',
  certificado: 'Ver en Monitoreo',
  hito: 'Abrir la entrega',
  seguimiento: 'Abrir seguimiento',
}

export function botonesDe(v: Vencimiento, estado: Estado, soloLectura: boolean): Boton[] {
  const lista: Boton[] = []
  if (v.tipo === 'dominio' || v.tipo === 'servicio' || v.tipo === 'llave') {
    const lugar = v.tipo === 'dominio' && estado !== 'ok' ? dondeSeRenueva(v.quien) : null
    if (lugar?.url) lista.push({ texto: `Renovar en ${lugar.nombre}`, href: lugar.url, icono: ICONO.salir })
    if (soloLectura) return lista
    if (v.tipo === 'dominio') lista.push({ texto: 'Comprobar fecha', accion: 'consultar', id: v.clave, icono: ICONO.comprobar })
    else lista.push({ texto: 'Cambiar fecha', accion: 'fecha', id: v.clave, icono: ICONO.fecha })
    return lista
  }
  if (v.tipo === 'sitio' && v.sitio) lista.push({ texto: 'Abrir el sitio', href: v.sitio, icono: ICONO.salir })
  if (v.enlace) lista.push({ texto: DONDE[v.tipo] ?? 'Abrir', href: v.enlace })
  return lista
}
