// Los recorridos de la ayuda del panel, como resultados del buscador: Ctrl K los
// ofrece y el asistente responde con ellos cuando le preguntan cómo se hace algo.
//
// Módulo puro. Aparte de buscar.ts porque arrastra los textos de los recorridos.

import type { Recorrido } from '../../data/ayuda/tipos'
import { normalizar, puntuar, terminos, type ResultadoBusqueda } from './buscar'

/** Dicen que se busca una guía, no de qué trata. */
const PIDE_GUIA = new Set(['guia', 'guias', 'ayuda', 'recorrido', 'recorridos', 'tutorial', 'paso', 'pasos', 'ensename', 'explicame', 'hago', 'hacer', 'hace'])

/**
 * «cobro», «cobrar» y «cobré» preguntan lo mismo, y el título solo usa una de las
 * tres. Quitar la terminación basta aquí: son una treintena de títulos conocidos.
 */
const raiz = (t: string) => (t.length > 6 ? t.slice(0, -2) : t.length > 4 ? t.slice(0, -1) : t)

/**
 * Cómo le dice la gente, cuando no es como lo dice el título. Pesan igual que él:
 * «se cayó un sitio» habla de una caída, aunque «sitio» salga en otro título.
 */
export const CLAVES: Record<string, string> = {
  'admin-seguimiento': 'llamada reunion pendiente anotar',
  'admin-portal': 'portal invitar acceso cliente',
  'admin-plano': 'cotizar cotizacion presupuesto propuesta precio',
  'admin-campana': 'correo email marketing masivo',
  'admin-presentacion': 'diapositivas slides proyectar',
  'admin-cobrar': 'link enlace de pago cobro whatsapp',
  'admin-cuenta-emitir': 'emitir enviar cuenta de cobro pagada',
  'admin-costo': 'servicio suscripcion dominio hosting costo',
  'admin-secreto': 'contrasena clave llave api boveda token',
  'admin-tasas': 'dolar trm euro uvt salario minimo',
  'admin-computo': 'vercel consumo cuota servidor',
  'admin-gastos': 'arriendo personales mes',
  'admin-caida': 'sitio cayo caido no abre no carga',
  'admin-monitor': 'monitoreo monitor uptime alertas vigilar',
  'admin-seguridad': 'ataques atacaron hackeo',
  'admin-bloquear': 'bloqueo atacante banear ip',
  'admin-caos': 'chaos falla provocar',
  'admin-respaldo': 'backup copia de seguridad',
  'admin-llave': 'huella passkey entrar sin github',
}

/** El enlace que abre un recorrido. Una página con id se abre desde su lista. */
export const enlaceGuia = (r: Recorrido): string => {
  const p = r.pasos[0]!
  return `${p.desde ?? p.pagina}?guia=${r.id}`
}

export function buscarGuias(consulta: string, guias: readonly Recorrido[], limite = 3): ResultadoBusqueda[] {
  const todos = terminos(consulta)
  const tema = todos.filter((t) => !PIDE_GUIA.has(t))
  const pide = tema.length < todos.length || /^como\b/.test(normalizar(consulta))
  // «ayuda» a secas: las primeras, que van en el orden en que se aprenden.
  if (!tema.length) return pide && todos.length ? guias.slice(0, limite).map((r) => fila(r, 1)) : []
  const ts = tema.map(raiz)
  return guias
    .map((r) => {
      const extra = `${r.resumen} ${r.tema ?? ''}`
      const p = Math.max(puntuar(ts, r.titulo, extra), puntuar(ts, CLAVES[r.id] ?? '', `${r.titulo} ${extra}`))
      // Quien escribe «facturas» quiere ir a la página; quien pregunta cómo, que le muestren.
      return fila(r, pide ? p * 1.6 : Math.min(1.2, p * 0.4))
    })
    .filter((r) => r.puntaje > 0)
    .sort((a, b) => b.puntaje - a.puntaje)
    .slice(0, limite)
}

const fila = (r: Recorrido, puntaje: number): ResultadoBusqueda => ({
  tipo: 'guia',
  titulo: r.titulo,
  detalle: `Recorrido · ${r.pasos.length} pasos`,
  href: enlaceGuia(r),
  puntaje,
  pasos: r.pasos.map((p) => `${p.titulo}: ${p.texto}`),
})
