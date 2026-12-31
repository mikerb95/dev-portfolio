// La marca de un término, para las listas que arma el navegador (las señales del
// celular, los resultados del analizador). Es el mismo marcado que PistaBase.astro
// y necesita sus estilos, así que la página debe tener al menos una pista propia.
//
// Módulo puro.

export type DatosPista = Record<string, string | number | null | undefined>

/** Solo lo que tiene valor, listo para el atributo. Sin datos, sin atributo. */
export function limpiarDatos(d: DatosPista | undefined): string | undefined {
  const con = Object.entries(d ?? {}).filter(([, v]) => v !== null && v !== undefined)
  return con.length ? JSON.stringify(Object.fromEntries(con)) : undefined
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)

/** `texto` se escapa aquí: puede venir de la red. */
export function marcaPista(id: string, texto: string, datos?: DatosPista): string {
  const json = limpiarDatos(datos)
  return `<span class="pista-sitio"><button type="button" class="pista pista-texto" data-pista="${esc(id)}"${json ? ` data-pista-datos="${esc(json)}"` : ''} aria-expanded="false" aria-haspopup="dialog">${esc(texto)}</button></span>`
}
