// Una tarea programada que se cae no da error: deja de sonar. Lo que se vigila es
// el silencio, y cuánto se aguanta lo decide `toleranciaMin`, la función del
// detector. Aquí el tiempo corre acelerado.

import type { Locale } from '../../../i18n/config'
import { toleranciaMin } from '../../cron-silencio'
import { taller } from './taller'

export const CADENCIAS = [10, 60, 1440] as const
/** Cuántos latidos se pueden perder antes del aviso, para dibujar la espera a escala. */
export const perdidos = (cada: number) => toleranciaMin(cada) / cada

const PASO = 520
const HUECOS = 11

const T = {
  es: {
    grupo: 'Cada cuánto corre', cada: (m: number) => (m === 1440 ? 'Cada día' : m === 60 ? 'Cada hora' : `Cada ${m} min`), dur: (m: number) => (m < 120 ? `${m} minutos` : `${m / 60} horas`),
    vivo: 'Cada corrida deja su marca. Mientras lata, no hay nada que avisar.', callado: (s: string) => `Se calló. Hasta ${s} puede ser una demora normal…`, aviso: (s: string) => `Pasaron ${s} en silencio: sale el aviso.`,
    callar: 'Callar la tarea', revivir: 'Revivirla',
  },
  en: {
    grupo: 'How often it runs', cada: (m: number) => (m === 1440 ? 'Every day' : m === 60 ? 'Every hour' : `Every ${m} min`), dur: (m: number) => (m < 120 ? `${m} minutes` : `${m / 60} hours`),
    vivo: 'Every run leaves its mark. While it beats, there is nothing to report.', callado: (s: string) => `It went quiet. Up to ${s} can be a normal delay…`, aviso: (s: string) => `${s} of silence: the alert goes out.`,
    callar: 'Silence the job', revivir: 'Bring it back',
  },
}

export function montarLatido(host: HTMLElement, idioma: Locale): () => void {
  const t = T[idioma]
  const tl = taller()
  let cada: number = CADENCIAS[0]
  let vivo = true
  let silencio = 0
  let marcas: ('late' | 'falta')[] = Array(6).fill('late')
  let reloj = 0
  host.innerHTML = `<div class="ax-latido"><div class="lt-banco" aria-hidden="true"><div class="lt-cinta">${'<i></i>'.repeat(HUECOS)}</div>
      <svg class="lt-campana" viewBox="0 0 24 24"><path d="M12 3.5c-3.4 0-5.6 2.5-5.6 6 0 4.5-1.9 5.8-2.9 7h17c-1-1.2-2.9-2.5-2.9-7 0-3.5-2.2-6-5.6-6zM10 19.5a2 2 0 0 0 4 0"/></svg></div>
    <div class="lt-espera" aria-hidden="true"><i></i></div>
    <p class="ax-dice" aria-live="polite"></p>
    <div class="lt-mandos"><button type="button" class="ay-btn ay-btn-suave" data-callar></button><div class="ax-fichitas" role="group" aria-label="${t.grupo}">${CADENCIAS.map((m) => `<button type="button" data-cada="${m}">${t.cada(m)}</button>`).join('')}</div></div></div>`
  const raiz = host.querySelector<HTMLElement>('.ax-latido')!
  const huecos = [...host.querySelectorAll<HTMLElement>('.lt-cinta i')]
  const dice = host.querySelector('.ax-dice')!
  const boton = host.querySelector<HTMLElement>('[data-callar]')!

  function pintar(nueva: boolean) {
    const vistas = marcas.slice(-HUECOS)
    huecos.forEach((h, i) => {
      const m = vistas[i - (HUECOS - vistas.length)]
      h.dataset.m = m ?? ''
      h.toggleAttribute('data-nueva', nueva && i === HUECOS - 1)
    })
    const tope = perdidos(cada)
    const alarma = silencio >= tope
    raiz.dataset.estado = vivo ? 'vivo' : alarma ? 'alarma' : 'callado'
    raiz.style.setProperty('--espera', String(Math.min(1, silencio / tope)))
    const dur = t.dur(toleranciaMin(cada))
    dice.textContent = vivo ? t.vivo : alarma ? t.aviso(dur) : t.callado(dur)
    boton.textContent = vivo ? t.callar : t.revivir
    host.querySelectorAll<HTMLElement>('[data-cada]').forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.cada) === cada)))
  }
  const avanzar = () => {
    marcas = [...marcas, vivo ? 'late' : 'falta'].slice(-HUECOS) as typeof marcas
    silencio = vivo ? 0 : silencio + 1
    pintar(true)
    // Ya sonó: seguir corriendo la cinta solo borraría lo que pasó.
    if (!vivo && silencio >= perdidos(cada)) detener()
  }
  const detener = () => {
    window.clearInterval(reloj)
    reloj = 0
  }
  const correr = () => {
    if (!reloj && !tl.quieto) reloj = window.setInterval(avanzar, PASO)
  }
  function poner(v: boolean) {
    vivo = v
    silencio = 0
    pintar(false)
    if (tl.quieto) while (!vivo && silencio < perdidos(cada)) avanzar()
    else correr()
  }

  pintar(false)
  correr()
  if (tl.quieto) poner(false)
  else tl.luego(2400, () => poner(false))
  host.addEventListener('click', (e) => {
    const b = (e.target as Element).closest<HTMLElement>('[data-callar], [data-cada]')
    if (!b) return
    tl.parar()
    if (b.dataset.cada) {
      cada = Number(b.dataset.cada)
      poner(false)
    } else poner(!vivo)
  }, { signal: tl.signal })
  return () => {
    detener()
    tl.cerrar()
  }
}
