// El chequeo diario: corrige las fechas de los dominios, decide qué avisar con
// las reglas puras y lo manda. Importa `src/db`: solo servidor.

import { sendEmail, sendPush, type NotifyResult } from '../notify'
import { siteUrl } from '../site'
import { armar } from './armar'
import { avisosDelDia, horaDeEntrega, PREFIJO, redactar, TIPOS_DEL_CHEQUEO } from './avisos'
import { FUENTES, guardarMarcas, leerFilas, refrescarDominios } from './db'

/** A dónde lleva el aviso al tocarlo. */
export const PAGINA = '/admin/vencimientos'

const escapar = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!)

export type ResultadoChequeo = {
  ok: true
  total: number
  notified: number
  results: NotifyResult[]
  dominios: { consultados: number; corregidos: number; sinRespuesta: number } | null
}

/** @param forzar el botón de probar: repite lo que está en alerta, o manda una prueba si no hay nada. */
export async function correrChequeo(forzar = false, ahora = new Date()): Promise<ResultadoChequeo> {
  // 1) La fecha de verdad. Si el registro no responde se avisa con la que hay:
  // una fecha vieja avisa mal, ninguna fecha no avisa.
  let dominios: ResultadoChequeo['dominios'] = null
  if (!forzar) {
    try {
      const r = await refrescarDominios(ahora)
      dominios = { consultados: r.consultados, corregidos: r.corregidos.length, sinRespuesta: r.sinRespuesta }
    } catch (e) {
      console.error('[domain-check] refrescarDominios', e)
    }
  }

  // 2) Qué está en alerta. Si una fuente no se pudo leer se corta aquí: seguir
  // borraría las marcas de todo lo que "desapareció" y mañana repetiría cada aviso.
  const { filas, marcas, fallas } = await leerFilas(['servicios', 'cobros', 'ajustes'])
  if (fallas.length) throw new Error(`No se pudieron leer ${fallas.map((f) => FUENTES[f]).join(' ni ')}`)

  const t = ahora.getTime()
  const vigilados = armar(filas, t).vencimientos.filter((v) => TIPOS_DEL_CHEQUEO.includes(v.tipo) && !v.avisaAparte)
  const r = avisosDelDia(vigilados, marcas, t, forzar)
  const total = Object.keys(r.marcas).length
  const prefijos = TIPOS_DEL_CHEQUEO.map((tipo) => PREFIJO[tipo]!)

  if (!r.avisos.length && !forzar) {
    await guardarMarcas(marcas, r.marcas, prefijos, ahora)
    return { ok: true, total, notified: 0, results: [], dominios }
  }

  // 3) Un solo aviso con todo.
  const { titulo, lineas, prioridad } = r.avisos.length
    ? redactar(r.avisos, t)
    : { titulo: 'Prueba de avisos', lineas: ['Todo está al día. Así te llegaría un vencimiento.'], prioridad: 3 as const }
  const enlace = `${siteUrl()}${PAGINA}`
  const entrega = forzar ? undefined : horaDeEntrega(t)
  const results = await Promise.all([
    sendEmail(
      titulo,
      `${titulo}\n\n${lineas.map((l) => `- ${l}`).join('\n')}\n\nVer: ${enlace}`,
      `<h2 style="font-family:system-ui">${escapar(titulo)}</h2><ul style="font-family:system-ui;font-size:14px">${lineas
        .map((l) => `<li>${escapar(l)}</li>`)
        .join('')}</ul><p style="font-family:system-ui"><a href="${enlace}">Ver vencimientos</a></p>`
    ),
    sendPush(titulo, lineas.join('\n'), {
      priority: prioridad,
      tags: 'warning,calendar',
      click: enlace,
      delay: entrega ? String(entrega) : undefined,
    }),
  ])

  // 4) Las marcas se guardan después de enviar: si todo lo configurado falló,
  // el aviso no llegó y mañana hay que volver a intentarlo.
  const llego = results.some((x) => x.ok) || results.every((x) => x.skipped)
  if (llego) await guardarMarcas(marcas, r.marcas, prefijos, ahora)
  else console.error('[domain-check] ningún canal entregó el aviso', results.map((x) => x.error))

  return { ok: true, total, notified: r.avisos.length, results, dominios }
}
