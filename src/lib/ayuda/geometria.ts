// Dónde va cada cosa: el globo del recorrido, la ficha de una pista y el trazo
// que las une a lo que explican.
//
// Módulo puro: recibe rectángulos y devuelve posiciones.

export type Caja = { left: number; top: number; width: number; height: number }

/** Bajo este ancho, globo y ficha son una hoja pegada a un borde. */
export const ANGOSTO = 640

const acotar = (v: number, min: number, max: number) => (max < min ? min : Math.max(min, Math.min(max, v)))
const r1 = (v: number) => Math.round(v * 10) / 10

export type Sitio = Caja & { modo: 'flota' | 'hoja'; lado: 'abajo' | 'arriba' | 'izquierda' | 'derecha' | 'suelto' }

/**
 * El globo va debajo del objetivo si cabe; si no, encima; si no, al lado; y si
 * no cabe en ninguna parte, abajo a la derecha. En celular es una hoja en el
 * borde contrario al objetivo, para no taparlo.
 *
 * `ventana` es el formulario donde está el objetivo: si hay sitio, el globo va
 * a su lado, porque encima taparía los campos que siguen.
 */
export function ubicarGlobo(objetivo: Caja | null, alto: number, vw: number, vh: number, ancho = 364, ventana: Caja | null = null): Sitio {
  if (vw < ANGOSTO) {
    // Una sección más alta que la pantalla tiene el centro abajo, pero lo que hay
    // que leer es su comienzo: si empieza arriba, la hoja se queda abajo.
    const abajo = !objetivo || objetivo.top <= vh * 0.2 || objetivo.top + objetivo.height / 2 <= vh * 0.5
    return {
      left: 10,
      width: vw - 20,
      height: alto,
      top: abajo ? Math.max(10, vh - alto - 10) : 10,
      modo: 'hoja',
      lado: abajo ? 'abajo' : 'arriba',
    }
  }
  const M = 16
  const SEP = 18
  const base = { width: ancho, height: alto, modo: 'flota' as const }
  if (!objetivo) return { ...base, left: vw - ancho - 24, top: Math.max(M, vh - alto - 24), lado: 'suelto' }

  if (ventana) {
    const top = acotar(objetivo.top + objetivo.height / 2 - alto / 2, M, vh - alto - M)
    const der = ventana.left + ventana.width + SEP * 2
    if (der + ancho <= vw - M) return { ...base, left: der, top, lado: 'derecha' }
    const alOtro = ventana.left - SEP * 2 - ancho
    if (alOtro >= M) return { ...base, left: alOtro, top, lado: 'izquierda' }
  }

  const izq = acotar(objetivo.left + objetivo.width / 2 - ancho / 2, M, vw - ancho - M)
  const debajo = objetivo.top + objetivo.height + SEP
  if (debajo + alto <= vh - M) return { ...base, left: izq, top: debajo, lado: 'abajo' }
  const encima = objetivo.top - SEP - alto
  if (encima >= M) return { ...base, left: izq, top: encima, lado: 'arriba' }

  const medio = acotar(objetivo.top + Math.min(objetivo.height, vh) / 2 - alto / 2, M, vh - alto - M)
  if (objetivo.left + objetivo.width + SEP + ancho <= vw - M) {
    return { ...base, left: objetivo.left + objetivo.width + SEP, top: medio, lado: 'derecha' }
  }
  if (objetivo.left - SEP - ancho >= M) return { ...base, left: objetivo.left - SEP - ancho, top: medio, lado: 'izquierda' }
  return { ...base, left: vw - ancho - 24, top: Math.max(M, vh - alto - 24), lado: 'suelto' }
}

/** La ficha de una pista: pegada al término, corrida lo justo para no salirse. */
export function ubicarFicha(ancla: Caja, alto: number, vw: number, vh: number, ancho = 320): Sitio {
  if (vw < ANGOSTO) {
    return { left: 10, width: vw - 20, height: alto, top: Math.max(10, vh - alto - 10), modo: 'hoja', lado: 'abajo' }
  }
  const M = 12
  const SEP = 10
  const left = acotar(ancla.left + ancla.width / 2 - ancho / 2, M, vw - ancho - M)
  const debajo = ancla.top + ancla.height + SEP
  const cabeAbajo = debajo + alto <= vh - M
  const encima = ancla.top - SEP - alto
  const arriba = !cabeAbajo && encima >= M
  return {
    left,
    width: ancho,
    height: alto,
    top: arriba ? encima : Math.min(debajo, Math.max(M, vh - M - alto)),
    modo: 'flota',
    lado: arriba ? 'arriba' : 'abajo',
  }
}

export type Trazo = { d: string; ax: number; ay: number; bx: number; by: number }

/** Curva del globo (a) al objetivo (b). Null si se tocan: no hay nada que unir. */
export function conector(objetivo: Caja, globo: Caja): Trazo | null {
  const oDer = objetivo.left + objetivo.width
  const oAba = objetivo.top + objetivo.height
  const gDer = globo.left + globo.width
  const gAba = globo.top + globo.height
  const cx = objetivo.left + objetivo.width / 2
  const cy = objetivo.top + objetivo.height / 2
  const INSET = 30
  let ax: number, ay: number, bx: number, by: number, d: string

  if (globo.top >= oAba + 6 || gAba <= objetivo.top - 6) {
    const debajo = globo.top >= oAba + 6
    ax = acotar(cx, globo.left + INSET, gDer - INSET)
    ay = debajo ? globo.top : gAba
    bx = acotar(ax, objetivo.left + 10, oDer - 10)
    by = debajo ? oAba + 3 : objetivo.top - 3
    const k = Math.max(10, Math.abs(ay - by) / 2) * (debajo ? 1 : -1)
    d = `M${r1(ax)} ${r1(ay)} C${r1(ax)} ${r1(ay - k)}, ${r1(bx)} ${r1(by + k)}, ${r1(bx)} ${r1(by)}`
  } else if (globo.left >= oDer + 6 || gDer <= objetivo.left - 6) {
    const der = globo.left >= oDer + 6
    ax = der ? globo.left : gDer
    ay = acotar(cy, globo.top + INSET, gAba - INSET)
    bx = der ? oDer + 3 : objetivo.left - 3
    by = acotar(ay, objetivo.top + 10, oAba - 10)
    const k = Math.max(10, Math.abs(ax - bx) / 2) * (der ? 1 : -1)
    d = `M${r1(ax)} ${r1(ay)} C${r1(ax - k)} ${r1(ay)}, ${r1(bx + k)} ${r1(by)}, ${r1(bx)} ${r1(by)}`
  } else {
    return null
  }
  return { d, ax: r1(ax), ay: r1(ay), bx: r1(bx), by: r1(by) }
}

type Punto = { x: number; y: number }

/**
 * ¿El cursor va camino de la ficha? Entre el término y la ficha hay un hueco, y
 * casi nadie lo cruza en línea recta: sin esta zona de paso la ficha se cierra
 * justo cuando la persona va a leerla. El paso es el trapecio que une los dos.
 */
export function enPaso(p: Punto, ancla: Caja, ficha: Caja): boolean {
  const dentro = (c: Caja, m = 0) =>
    p.x >= c.left - m && p.x <= c.left + c.width + m && p.y >= c.top - m && p.y <= c.top + c.height + m
  if (dentro(ancla, 4) || dentro(ficha, 4)) return true
  const debajo = ficha.top >= ancla.top + ancla.height
  const y0 = debajo ? ancla.top + ancla.height : ficha.top + ficha.height
  const y1 = debajo ? ficha.top : ancla.top
  if (y1 <= y0 || p.y < y0 || p.y > y1) return false
  const t = (p.y - y0) / (y1 - y0)
  const [a, b] = debajo ? [ancla, ficha] : [ficha, ancla]
  const izq = a.left + (b.left - a.left) * t
  const der = a.left + a.width + (b.left + b.width - a.left - a.width) * t
  return p.x >= izq - 8 && p.x <= der + 8
}

const choca = (a: Caja, b: Caja, m = 4) =>
  a.left < b.left + b.width + m && b.left < a.left + a.width + m && a.top < b.top + b.height + m && b.top < a.top + a.height + m

/**
 * Dónde va el nombre de cada zona del mapa. Prueba lugares alrededor de su marco
 * y se queda con el primero que no tape otro nombre ni se salga; si ninguno
 * sirve devuelve null, y ese nombre solo se lee al elegir la zona.
 */
export function etiquetasMapa(zonas: readonly Caja[], anchos: readonly number[], vw: number, vh: number, alto = 24): (Caja | null)[] {
  const puestas: Caja[] = []
  return zonas.map((z, i) => {
    const w = anchos[i]
    const der = z.left + z.width
    const aba = z.top + z.height
    const candidatas: [number, number][] = [
      [z.left + 10, z.top - alto / 2],
      [der - w - 10, z.top - alto / 2],
      [z.left, z.top - alto - 5],
      [z.left, aba + 5],
      [der - w, aba + 5],
      [z.left - w - 6, z.top + z.height / 2 - alto / 2],
      [der + 6, z.top + z.height / 2 - alto / 2],
      [z.left + 10, aba - alto / 2],
    ]
    for (const [left, top] of candidatas) {
      const c = { left, top, width: w, height: alto }
      // Sobre el borde solo si el marco es más ancho que el nombre.
      const sobreBorde = top === z.top - alto / 2 || top === aba - alto / 2
      if (sobreBorde && z.width < w + 20) continue
      if (left < 6 || top < 6 || left + w > vw - 6 || top + alto > vh - 6) continue
      if (puestas.some((p) => choca(p, c))) continue
      puestas.push(c)
      return c
    }
    return null
  })
}
