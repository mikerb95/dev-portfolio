// El centro de ayuda: buscar, ver los recorridos de esta pantalla, seguir uno a
// medias, abrir el mapa o escribirle a Mike.
//
// Solo navegador.

import type { ContextoAyuda, Pista, Recorrido } from '../../../data/ayuda/tipos'
import { coincide, recorridosDeAqui, recorridosPara, sugerido, zonasDe } from '../logica'
import { textosAyuda } from '../textos'
import { almacen } from './almacen'
import { cargarAyuda } from './cargar'
import { destino, devolverFoco, esc, icono, ofrecible, pantalla, rutaAqui, visible } from './dom'
import { abrirMapa } from './mapa'
import { motorRecorridos } from './recorrido'

export async function abrirCentro(c: ContextoAyuda, origen: HTMLElement | null): Promise<void> {
  if (document.querySelector('.ay-centro')) return
  const ayuda = await cargarAyuda(c)
  const T = textosAyuda(c.idioma)
  const alm = almacen(c)
  // Con un recorrido abierto, la ayuda lo deja en pausa: dos capas a la vez
  // explicando cosas distintas no ayudan a nadie. Va antes de leer el avance,
  // para que aparezca aquí mismo como «Seguir donde ibas».
  if (alm.leer().activa) (await motorRecorridos(c)).pausarActivo()
  const rs = recorridosPara(ayuda.recorridos, c).filter(ofrecible)
  const ruta = rutaAqui()
  const aqui = recorridosDeAqui(rs, { pagina: ruta, panel: null })
  const resto = rs.filter((r) => !aqui.includes(r))
  const { hechas, pausada } = alm.leer()
  const hechos = rs.filter((r) => hechas.includes(r.id)).length
  const sig = sugerido(rs, hechas, pantalla())
  const seguir = pausada && rs.find((r) => r.id === pausada.id && r.pasos[pausada.paso])
  const hayMapa = zonasDe(ayuda.zonas, ruta, c.rol).some((z) => visible(z.selector))
  const contacto = ayuda.contacto(c.rol)
  const palabras = Object.values(ayuda.pistas).filter((p) => !p.roles || p.roles.includes(c.rol))

  const fila = (r: Recorrido) => `
    <li><button type="button" class="ay-fila" data-recorrido="${esc(r.id)}"${hechas.includes(r.id) ? ' data-hecho' : ''}>
      <span class="ay-fila-marca" aria-hidden="true">${icono.hecho}</span>
      <span class="ay-fila-texto"><b>${esc(r.titulo)}</b><span>${esc(r.resumen)}</span>${r.en && r.en !== pantalla() ? `<span class="ay-donde">${icono[r.en]}${r.en === 'celular' ? T.enCelular : T.enOtro}</span>` : ''}</span>
      <span class="ay-fila-pasos">${T.pasos(r.pasos.length)}<span class="ay-solo-voz">${hechas.includes(r.id) ? T.yaHecho : ''}</span></span>
    </button></li>`
  const grupo = (titulo: string, lista: readonly Recorrido[]) =>
    lista.length ? `<section><h3>${titulo}</h3><ul>${lista.map(fila).join('')}</ul></section>` : ''
  const porTema = (lista: readonly Recorrido[]): [string, Recorrido[]][] => {
    const temas = new Map<string, Recorrido[]>()
    for (const r of lista) {
      const tema = r.tema ?? (aqui.length ? ayuda.resto : T.recorridos)
      temas.set(tema, [...(temas.get(tema) ?? []), r])
    }
    return [...temas]
  }
  const palabra = (p: Pista) => `<li class="ay-palabra"><b>${esc(p.titulo)}</b><p>${esc(p.que)}</p></li>`

  const d = document.createElement('dialog')
  d.className = 'ay-centro'
  // En las páginas públicas Lenis se queda con la rueda del ratón: sin esto la
  // lista no se podría desplazar.
  d.setAttribute('data-lenis-prevent', '')
  d.setAttribute('aria-labelledby', 'ay-centro-t')
  d.innerHTML = `
    <header class="ay-centro-cab">
      <div><h2 id="ay-centro-t">${T.ayuda}</h2><p>${hechos === 0 ? T.teLoMuestro : hechos === rs.length ? T.todosRecorridos : T.llevas(hechos, rs.length)}</p></div>
      <button type="button" class="ay-x" data-cerrar aria-label="${T.cerrarAyuda}">${icono.cerrar}</button>
      <span class="ay-avance" aria-hidden="true" style="--hasta:${rs.length ? hechos / rs.length : 0}"></span>
    </header>
    <label class="ay-buscar">${icono.buscar}<span class="ay-solo-voz">${T.buscar}</span><input type="search" placeholder="${T.queNecesitas}" autocomplete="off" spellcheck="false"/></label>
    <div class="ay-centro-lista">
      <div data-vista="inicio">
        ${seguir ? `<button type="button" class="ay-seguir" data-recorrido="${esc(seguir.id)}"><span><small>${T.seguirDonde}</small><b>${esc(seguir.titulo)}</b></span><span class="ay-seguir-tramos" aria-hidden="true">${seguir.pasos.map((_, i) => `<i${i <= pausada!.paso ? ' class="hecho"' : ''}></i>`).join('')}</span>${icono.ir}</button>` : ''}
        ${hayMapa ? `<button type="button" class="ay-abrir-mapa" data-mapa>${icono.mapa}<span><b>${T.mapa}</b><span>${T.mapaSub}</span></span></button>` : ''}
        ${grupo(T.aqui, aqui)}${porTema(resto).map(([tema, lista]) => grupo(esc(tema), lista)).join('')}
      </div>
      <div data-vista="busqueda" hidden></div>
    </div>
    <footer class="ay-centro-pie"><span>${T.noEstaLoQueBuscas}</span><a href="${esc(destino(contacto.href, c.idioma))}"${/^https?:/.test(contacto.href) ? ' target="_blank" rel="noopener"' : ''}>${esc(contacto.texto)}${icono.ir}</a></footer>
    <div class="ay-solo-voz" role="status" aria-live="polite"></div>`
  document.body.append(d)
  if (sig) d.querySelector(`[data-recorrido="${CSS.escape(sig.id)}"].ay-fila`)?.setAttribute('data-sugerido', '')

  const inicio = d.querySelector<HTMLElement>('[data-vista="inicio"]')!
  const busqueda = d.querySelector<HTMLElement>('[data-vista="busqueda"]')!
  const campo = d.querySelector<HTMLInputElement>('input')!
  const voz = d.querySelector<HTMLElement>('[role="status"]')!

  campo.addEventListener('input', () => {
    const q = campo.value.trim()
    inicio.hidden = !!q
    busqueda.hidden = !q
    if (!q) return void (voz.textContent = '')
    const rr = rs.filter((r) => coincide(q, r.titulo, r.resumen, ...r.pasos.flatMap((p) => [p.titulo, p.texto])))
    const pp = palabras.filter((p) => coincide(q, p.titulo, p.que))
    busqueda.innerHTML =
      grupo(T.recorridos, rr) +
        (pp.length ? `<section><h3>${T.queSignifica}</h3><ul>${pp.map(palabra).join('')}</ul></section>` : '') ||
      `<p class="ay-vacio">${esc(T.nada(q))}</p>`
    voz.textContent = T.resultados(rr.length + pp.length)
  })

  let cierre: 'nada' | 'accion' = 'nada'
  const cerrar = (accion?: () => void) => {
    if (accion) cierre = 'accion'
    d.close()
    accion?.()
  }
  d.addEventListener('click', (e) => {
    const t = e.target as Element
    const r = t.closest<HTMLElement>('[data-recorrido]')
    if (r) cerrar(() => void motorRecorridos(c).then((m) => m.iniciar(r.dataset.recorrido!)))
    else if (t.closest('[data-mapa]')) cerrar(() => void abrirMapa(c, origen))
    // El propio `<dialog>` es el fondo: su contenido lo cubre entero.
    else if (t.closest('[data-cerrar]') || t === d) cerrar()
  })
  d.addEventListener('close', () => {
    d.remove()
    if (cierre === 'nada') devolverFoco(origen)
  })

  d.showModal()
  // En celular, enfocar el campo sube el teclado y tapa la lista.
  if (window.innerWidth >= 640) campo.focus()
  else d.querySelector<HTMLElement>('[data-cerrar]')?.focus()
}
