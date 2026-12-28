// Detección de anomalías del micro-SIEM. Estadística simple y EXPLICABLE
// (z-score sobre una baseline histórica) - se defiende mejor ante un jurado que
// una caja negra, y no necesita entrenamiento ni dependencias.
//
// Todo aquí es puro y testeable; el cron le pasa los agregados leídos de la DB.
// Ver docs/plan-security-observability.md.

export type AnomalyKind = 'spike' | 'new_pattern' | 'geo_anomaly' | 'auth_probing' | 'error_burst'

export type Anomaly = {
  kind: AnomalyKind
  category: string
  zScore: number | null
  baseline: number
  observed: number
  detail: string
}

export function mean(xs: number[]): number {
  if (xs.length === 0) return 0
  return xs.reduce((a, b) => a + b, 0) / xs.length
}

export function stddev(xs: number[], avg = mean(xs)): number {
  if (xs.length < 2) return 0
  const variance = xs.reduce((a, b) => a + (b - avg) ** 2, 0) / (xs.length - 1)
  return Math.sqrt(variance)
}

/**
 * z-score de `observed` frente a una baseline. Con una baseline plana (desviación
 * 0) no está definido: devuelve 0 si `observed` coincide y null si difiere. Quien
 * detecta picos no puede quedarse en ese null (ver `detectSpikes`).
 */
export function zScore(observed: number, baseline: number[]): number | null {
  if (baseline.length < 2) return null
  const avg = mean(baseline)
  const sd = stddev(baseline, avg)
  if (sd === 0) return observed === avg ? 0 : null
  return (observed - avg) / sd
}

export type SpikeInput = {
  category: string
  observed: number
  /** Serie histórica de la MISMA franja (p. ej. misma hora en 30 días). */
  baseline: number[]
}

/** Días de historia a partir de los cuales la comparación dice algo. */
export const MIN_HISTORIA = 5
/** Sin historia con qué comparar, solo avisa por volumen: esto ya es mucho aquí. */
export const PICO_SIN_HISTORIA = 50

/**
 * Detecta picos: z-score > `threshold` Y un mínimo absoluto de eventos, para no
 * alertar por ruido estadístico sobre volúmenes diminutos (p. ej. de 0→2).
 *
 * La desviación tiene un piso de 1 evento. Sin él, una categoría que siempre
 * tiene el mismo volumen (0, por ejemplo) tenía desviación 0 y ningún salto, ni
 * de 500, contaba como pico: el detector era ciego justo donde un pico es más
 * claro. Con poca historia manda `sinHistoria`, un umbral absoluto.
 */
export function detectSpikes(
  inputs: SpikeInput[],
  threshold = 3,
  minObserved = 10,
  sinHistoria = PICO_SIN_HISTORIA
): Anomaly[] {
  const out: Anomaly[] = []
  for (const { category, observed, baseline } of inputs) {
    if (observed < minObserved) continue
    const avg = mean(baseline)
    if (baseline.length < MIN_HISTORIA) {
      if (observed < sinHistoria) continue
      out.push({
        kind: 'spike',
        category,
        zScore: null,
        baseline: round2(avg),
        observed,
        detail: `${observed} eventos '${category}' en una hora (sin historia suficiente para comparar)`,
      })
      continue
    }
    const z = (observed - avg) / Math.max(stddev(baseline, avg), 1)
    if (z > threshold) {
      out.push({
        kind: 'spike',
        category,
        zScore: round2(z),
        baseline: round2(avg),
        observed,
        detail: `${observed} eventos '${category}' vs media ${avg.toFixed(1)} (z=${z.toFixed(1)})`,
      })
    }
  }
  return out
}

const round2 = (n: number) => Math.round(n * 100) / 100

export type PatternInput = { path: string; count: number }

/**
 * Patrones nuevos: rutas nunca vistas en la baseline que ya se repiten mucho en
 * la ventana actual (sondeo de una vulnerabilidad concreta). `knownPaths` es el
 * conjunto de rutas vistas históricamente.
 */
export function detectNewPatterns(
  current: PatternInput[],
  knownPaths: Set<string>,
  minCount = 10,
  /** Por ruta: orígenes y cuántos quedaron bloqueados, para decirlo en la alerta. */
  estado?: Map<string, { ips: number; bloqueadas: number }>
): Anomaly[] {
  const out: Anomaly[] = []
  for (const c of current) {
    if (c.count >= minCount && !knownPaths.has(c.path)) {
      out.push({
        kind: 'new_pattern',
        category: 'recon',
        zScore: null,
        baseline: 0,
        observed: c.count,
        detail: `ruta nueva '${c.path}' sondeada ${c.count} veces (no vista antes)${sufijoBloqueo(estado?.get(c.path))}`,
      })
    }
  }
  return out
}

function sufijoBloqueo(e: { ips: number; bloqueadas: number } | undefined): string {
  if (!e || e.ips === 0) return ''
  if (e.bloqueadas === e.ips) return ` · ${e.ips === 1 ? 'su origen quedó bloqueado' : `sus ${e.ips} orígenes quedaron bloqueados`}`
  return ` · ${e.bloqueadas} de ${e.ips} orígenes bloqueados`
}

export type GeoInput = { country: string; count: number }

/**
 * Geo-anomalía: un país que NO estaba en el top histórico de orígenes hostiles
 * entra al top-N actual con volumen relevante.
 */
export function detectGeoAnomalies(
  currentTop: GeoInput[],
  knownCountries: Set<string>,
  topN = 3,
  minCount = 10
): Anomaly[] {
  const out: Anomaly[] = []
  for (const g of currentTop.slice(0, topN)) {
    if (!g.country) continue
    if (g.count >= minCount && !knownCountries.has(g.country)) {
      out.push({
        kind: 'geo_anomaly',
        category: 'geo',
        zScore: null,
        baseline: 0,
        observed: g.count,
        detail: `origen nuevo en el top: ${g.country} con ${g.count} eventos`,
      })
    }
  }
  return out
}
