// Una versión nueva se pone delante; las de antes no se borran.

const hoja = (n: number, x: number, y: number) =>
  `<g class="ve-hoja v${n}"><rect x="${x}" y="${y}" width="74" height="92" rx="10"/><rect class="ve-tag" x="${x + 10}" y="${y + 11}" width="26" height="15" rx="5"/><text x="${x + 23}" y="${y + 22}" text-anchor="middle">v${n}</text>
    ${[38, 50, 62, 74].map((d, i) => `<rect class="ae-linea fija" x="${x + 10}" y="${y + d}" width="${[54, 44, 50, 30][i]}" height="4.5" rx="2.2"/>`).join('')}</g>`

export function dibujarVersiones(): string {
  return `<svg class="ae ae-versiones" viewBox="0 0 320 132" aria-hidden="true" focusable="false">
    ${hoja(1, 34, 12)}${hoja(2, 62, 20)}${hoja(3, 90, 28)}
    <path class="ve-guia una" pathLength="1" d="M170 74h26"/><path class="ve-guia dos" pathLength="1" d="M142 16c20-4 34-1 54 12"/>
    <g class="ve-nota una"><text x="204" y="72">La que ves</text><text class="menor" x="204" y="87">siempre la última</text></g>
    <g class="ve-nota dos"><text class="menor" x="204" y="33">Guardadas,</text><text class="menor" x="204" y="46">no se borran</text></g>
  </svg>`
}
