// Qué pasa entre "Pagar ahora" y "Pagada". Lo que tiene que quedar claro es
// dónde NO están los datos de la tarjeta: por eso hay dos carriles debajo, y el
// de la tarjeta ni siquiera llega aquí. Sale en el portal y en los enlaces de pago.

const nodo = (x: number, i: number, nombre: string, icono: string) =>
  `<g class="vp-nodo n${i}"><rect x="${x - 23}" y="26" width="46" height="40" rx="12"/><g class="vp-icono" transform="translate(${x - 9} 37)">${icono}</g><text x="${x}" y="82" text-anchor="middle">${nombre}</text></g>`

export function dibujarViajePago(origen = 'Tu portal', carril = 'Factura y valor'): string {
  return `<svg class="ae ae-viaje" viewBox="0 0 320 166" aria-hidden="true" focusable="false">
    <path class="vp-ruta" d="M67 40H133M187 40H253M253 54H187M133 54H67"/>
    <path class="vp-luz ida1" pathLength="1" d="M67 40H133"/><path class="vp-luz ida2" pathLength="1" d="M187 40H253"/>
    <path class="vp-luz vuelta1" pathLength="1" d="M253 54H187"/><path class="vp-luz vuelta2" pathLength="1" d="M133 54H67"/>
    ${nodo(44, 0, origen, '<rect x="0" y="1" width="18" height="16" rx="3"/><path d="M0 6h18M4 11h6"/>')}
    ${nodo(160, 1, 'Wompi', '<rect x="0" y="2" width="18" height="13" rx="3"/><path d="M0 6.5h18M3 11h4"/>')}
    ${nodo(276, 2, 'Tu banco', '<path d="M0 6l9-5 9 5zM2.5 8v6M7 8v6M11 8v6M15.5 8v6M0 16.5h18"/>')}
    <g class="vp-pagada"><rect x="13" y="6" width="62" height="16" rx="8"/><text x="44" y="17.2" text-anchor="middle">Pagada</text></g>
    <g class="vp-carril valor"><rect x="21" y="100" width="278" height="26" rx="8"/><text x="33" y="117">${carril}</text></g>
    <g class="vp-carril tarjeta"><rect x="137" y="134" width="162" height="26" rx="8"/><text x="149" y="151">Datos de tu tarjeta</text></g>
    <g class="vp-no"><rect x="21" y="134" width="106" height="26" rx="8"/><path d="M33 143l8 8m0-8l-8 8"/><text x="48" y="151">No los veo</text></g>
  </svg>`
}
