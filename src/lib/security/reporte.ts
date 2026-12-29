// Contrato del aviso que un proyecto vigilado manda a /api/security/ingest, nivel
// "solo aviso" (docs/plan-skill-micro-siem.md §5). Módulo puro.
//
// Es una lista cerrada: lo que no está aquí se descarta sin guardarlo. Si un
// proyecto manda de más por error (una IP, una ruta), no puede quedar escrito.

export const TIPOS_DE_AVISO: Record<string, string> = {
  fuerza_bruta: 'Adivinando contraseñas',
  acceso_sospechoso: 'Alguien entró tras varios fallos',
  enumeracion: 'Buscando clientes o cuentas',
  inyeccion: 'Intentos de inyectar código',
  sondeo: 'Buscando vulnerabilidades',
  abuso: 'Exceso de peticiones',
}

export type Aviso = { id: string; tipo: string; gravedad: 'alta' | 'critica'; hora: Date }

/** El origen reintenta durante un día; el resto es margen para relojes torcidos. */
const ANTIGUEDAD_MAX_MS = 2 * 86_400_000
const ADELANTO_MAX_MS = 10 * 60_000

export function validarAviso(crudo: unknown, ahora: number): Aviso | null {
  if (!crudo || typeof crudo !== 'object') return null
  const { id, tipo, gravedad, hora } = crudo as Record<string, unknown>
  if (typeof id !== 'string' || !/^[\w-]{8,64}$/.test(id)) return null
  if (typeof tipo !== 'string' || !Object.hasOwn(TIPOS_DE_AVISO, tipo)) return null
  if (gravedad !== 'alta' && gravedad !== 'critica') return null
  const ms = typeof hora === 'string' ? Date.parse(hora) : NaN
  if (!(ms > ahora - ANTIGUEDAD_MAX_MS && ms < ahora + ADELANTO_MAX_MS)) return null
  return { id, tipo, gravedad, hora: new Date(ms) }
}
