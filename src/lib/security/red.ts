// A quién se le atribuye una petición. Módulo puro y sin imports a propósito:
// viaja con el clasificador en la versión portable (scripts/build-micro-siem.mjs).

/** Expande una IPv6 a sus 8 grupos (sin ceros a la izquierda). null si no es IPv6. */
function gruposIpv6(ip: string): string[] | null {
  if (!ip.includes(':')) return null
  const s = ip.split('%')[0]!.replace(/\/64$/, '').toLowerCase()
  // Con IPv4 embebida (`64:ff9b::1.2.3.4`) se compara la dirección exacta.
  if (s.includes('.')) return null
  const partes = s.split('::')
  if (partes.length > 2) return null
  const a = partes[0] ? partes[0].split(':') : []
  const b = partes.length === 2 && partes[1] ? partes[1].split(':') : []
  let grupos = a
  if (partes.length === 2) {
    const faltan = 8 - a.length - b.length
    if (faltan < 1) return null
    grupos = [...a, ...Array<string>(faltan).fill('0'), ...b]
  }
  if (grupos.length !== 8 || grupos.some((g) => !/^[0-9a-f]{1,4}$/.test(g))) return null
  return grupos.map((g) => g.replace(/^0+(?=.)/, ''))
}

/** IPv4 mapeada en IPv6 (`::ffff:1.2.3.4`) → `1.2.3.4`; el resto, igual. */
function normalizarIp(ip: string): string {
  const m = /^::ffff:(\d{1,3}(?:\.\d{1,3}){3})$/i.exec(ip.trim())
  return m ? m[1]! : ip.trim().toLowerCase()
}

/**
 * Con qué clave se bloquea, se cuenta y se recuerda a un origen. En IPv4, su
 * dirección. En IPv6, su red /64 (`2800:e2:1a80:1234::/64`): es lo mínimo que un
 * operador entrega a UN cliente, así que quien tiene una dirección tiene las
 * 2^64 del bloque. Con la dirección exacta, un atacante estrenaba una en cada
 * petición y ni el bloqueo ni el límite de peticiones lo alcanzaban nunca.
 *
 * Aplicarla dos veces da lo mismo, así que acepta tanto una IP como una clave
 * ya guardada. Lo que no reconoce lo devuelve tal cual.
 */
export function claveDeRed(ip: string): string {
  const x = normalizarIp(ip)
  const g = gruposIpv6(x)
  return g ? `${g.slice(0, 4).join(':')}::/64` : x
}
