// Cómo un sitio sabe qué fuentes tienes sin preguntarlo: pide el mismo texto en
// cada una y mide el ancho. Si no cambia, el navegador usó la de reemplazo y no
// la tienes. La lista de síes y noes es la señal.
//
// La medición real no corre aquí: el equipo es inventado y las "fuentes" son las
// familias genéricas, que existen en cualquier navegador.

import type { Locale } from '../../../i18n/config'
import { alElegir, taller } from './taller'

/** El texto con el que mide el recolector: letras anchas y angostas. */
export const TEXTO_PRUEBA = 'mmmmmmmmmmlli'

const FUENTES = [
  { nombre: 'Georgia', familia: 'serif' },
  { nombre: 'Calibri', familia: null },
  { nombre: 'Courier New', familia: 'monospace' },
  { nombre: 'Ubuntu', familia: null },
] as const

const T = {
  es: {
    ejemplo: 'Ejemplo: un equipo inventado',
    grupo: 'Prueba cada fuente',
    reemplazo: 'De reemplazo',
    si: (f: string) => `${f}: el ancho cambió, así que está instalada`,
    no: (f: string) => `${f}: mide igual que la de reemplazo, no está`,
  },
  en: {
    ejemplo: 'Example: a made-up device',
    grupo: 'Try each font',
    reemplazo: 'Fallback',
    si: (f: string) => `${f}: the width changed, so it is installed`,
    no: (f: string) => `${f}: same width as the fallback, not installed`,
  },
}

export function montarFuentes(host: HTMLElement, idioma: Locale): () => void {
  const t = T[idioma]
  const tl = taller()
  host.innerHTML = `<div class="ax-fuentes"><p class="ax-origen">${t.ejemplo}</p>
    <div class="fu-banco" aria-hidden="true">
      <div class="fu-fila base"><span class="fu-nombre">${t.reemplazo}</span><span class="fu-texto">${TEXTO_PRUEBA}</span></div>
      <div class="fu-fila prueba"><span class="fu-nombre"></span><span class="fu-texto">${TEXTO_PRUEBA}</span></div>
      <i class="fu-regla base"></i><i class="fu-regla prueba"></i>
    </div>
    <p class="ax-dice" aria-live="polite"></p>
    <div class="ax-fichitas" role="group" aria-label="${t.grupo}">${FUENTES.map(
      (f, i) => `<button type="button" data-i="${i}" aria-pressed="false">${f.nombre}<i data-esta="${f.familia ? 'si' : 'no'}"></i></button>`
    ).join('')}</div></div>`
  const banco = host.querySelector<HTMLElement>('.fu-banco')!
  const prueba = banco.querySelector<HTMLElement>('.fu-fila.prueba')!
  const dice = host.querySelector<HTMLElement>('.ax-dice')!
  const botones = [...host.querySelectorAll<HTMLElement>('.ax-fichitas button')]
  // `offsetWidth` y no la caja en pantalla: la ficha entra con un cambio de escala.
  const ancho = (fila: string) => banco.querySelector<HTMLElement>(`${fila} .fu-texto`)!.offsetWidth

  function probar(i: number) {
    const f = FUENTES[i]
    prueba.querySelector('.fu-nombre')!.textContent = f.nombre
    const texto = prueba.querySelector<HTMLElement>('.fu-texto')!
    texto.style.fontFamily = f.familia ?? ''
    // El ancho se mide para dibujar la regla; no sale de aquí.
    const [a, b] = [ancho('.base'), ancho('.prueba')]
    banco.style.setProperty('--base', `${a}px`)
    banco.style.setProperty('--prueba', `${b}px`)
    banco.dataset.cambia = a !== b ? 'si' : 'no'
    dice.textContent = (f.familia ? t.si : t.no)(f.nombre)
    botones.forEach((x, k) => {
      x.setAttribute('aria-pressed', String(k === i))
      if (k === i) x.setAttribute('data-visto', '')
    })
  }

  probar(0)
  if (tl.quieto) botones.forEach((b) => b.setAttribute('data-visto', ''))
  else [1, 2, 3].forEach((i, k) => tl.luego(1500 + k * 1500, () => probar(i)))
  alElegir(host, '.ax-fichitas button', tl, (b) => {
    tl.parar()
    probar(Number(b.dataset.i))
  })
  return tl.cerrar
}
