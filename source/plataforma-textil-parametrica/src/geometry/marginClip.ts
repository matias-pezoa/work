/**
 * Margen al borde como MASCARA DE RECORTE (opcion `edgeClip` del modo Corte
 * laser): un elemento que cruza el margen no se descarta entero, se recorta
 * contra la zona permitida — los calados quedan cerrados con su lado sobre
 * la linea del margen, los cortes de linea terminan en ella.
 *
 * Zona permitida = {p dentro de la pieza y a >= margen de todo borde}, la
 * misma regla que `fits()` en laserCut.ts.
 *
 * - Cortes de LINEA: se recortan aca, sin libreria, con esa regla exacta:
 *   cada tramo se recorre en pasos de `SCAN_STEP_MM` y cada cruce se ubica
 *   por biseccion. NO usar el recorte de trazos abiertos de clipper2-js
 *   (1.2.4): con dos lineas que se cruzan devolvio una sola y dejo
 *   verticales sin recortar (verificado).
 * - CALADOS cerrados: interseccion de Clipper2 contra la zona armada como
 *   pieza menos la union de una "capsula" de radio `margen` por arista
 *   (NO su `InflatePaths`, que en 1.2.4 da areas erroneas). Las capsulas son
 *   poligonos CIRCUNSCRITOS: la zona queda ~0,1 mm mas chica que la ideal,
 *   del lado seguro. Ademas cada resultado se verifica con la regla exacta:
 *   si algun vertice la violara, ese calado se descarta (nunca se corta mal).
 */
import { Clipper, FillRule, type Paths64 } from 'clipper2-js'
import {
  distanceToBoundaryEdges,
  pointInBoundary,
  polygonArea,
  polylineLength,
  type Boundary,
  type Vec2,
} from './polygon'

/** Unidades de Clipper por mm (micrones). */
const SCALE = 1000
/** Lados del circulo de cada extremo de capsula. */
const CAP_SIDES = 32
/** Paso con que se recorre una linea buscando cruces del margen (mm). */
const SCAN_STEP_MM = 0.25
/** Precision del punto de cruce (mm). */
const CROSS_TOL_MM = 1e-4

export interface ClipShape {
  points: Vec2[]
  closed: boolean
}

export interface MarginClip {
  /**
   * Recorta trazos de un elemento contra la zona permitida. Descarta lo que
   * queda mas chico que `minFeature` (un calado sin area o una linea de
   * menos de `minFeature` mm: el haz solo quemaria un punto).
   */
  clip(shapes: readonly ClipShape[], minFeature: number): ClipShape[]
}

const toPath = (pts: readonly Vec2[]) =>
  pts.map(([x, z]) => ({ x: Math.round(x * SCALE), y: Math.round(z * SCALE) }))
const fromPath = (path: Paths64[number]): Vec2[] =>
  path.map((p) => [p.x / SCALE, p.y / SCALE] as const)

/** Poligono que contiene todos los puntos a <= r del segmento [a, b] (circunscrito). */
function capsule([ax, az]: Vec2, [bx, bz]: Vec2, r: number): Vec2[] {
  const R = r / Math.cos(Math.PI / CAP_SIDES)
  const a0 = Math.atan2(bz - az, bx - ax) + Math.PI / 2
  const half = CAP_SIDES / 2
  const pts: Vec2[] = []
  for (let k = 0; k <= half; k++) {
    const t = a0 + (Math.PI * k) / half
    pts.push([ax + R * Math.cos(t), az + R * Math.sin(t)])
  }
  for (let k = 0; k <= half; k++) {
    const t = a0 + Math.PI + (Math.PI * k) / half
    pts.push([bx + R * Math.cos(t), bz + R * Math.sin(t)])
  }
  return pts
}

function allowedRegion(sheet: Boundary, margin: number): Paths64 {
  const solid = Clipper.Difference(
    [toPath(sheet.outer)],
    sheet.holes.map(toPath) as Paths64,
    FillRule.NonZero,
  )
  if (!(margin > 0)) return solid
  const caps = [sheet.outer, ...sheet.holes].flatMap((loop) =>
    loop.map((p, i) => toPath(capsule(p, loop[(i + 1) % loop.length], margin))),
  )
  const band = Clipper.Union(caps as Paths64, undefined, FillRule.NonZero)
  return Clipper.Difference(solid, band, FillRule.NonZero)
}

const lerp2 = (a: Vec2, b: Vec2, t: number): Vec2 => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
]

/**
 * Tramos de una polilinea que quedan dentro de la zona permitida (`inside`).
 * Cada tramo se muestrea; entre una muestra adentro y una afuera el cruce se
 * ubica por biseccion, quedandose siempre con el lado de ADENTRO.
 */
export function clipPolyline(
  points: readonly Vec2[],
  inside: (p: Vec2) => boolean,
): Vec2[][] {
  const runs: Vec2[][] = []
  let run: Vec2[] | null = null
  const cross = (a: Vec2, b: Vec2, aIn: boolean): Vec2 => {
    // a y b de distinto lado: converge al punto de adentro mas cercano al borde.
    let lo = 0
    let hi = 1
    const len = Math.hypot(b[0] - a[0], b[1] - a[1])
    while ((hi - lo) * len > CROSS_TOL_MM) {
      const mid = (lo + hi) / 2
      if (inside(lerp2(a, b, mid)) === aIn) lo = mid
      else hi = mid
    }
    return lerp2(a, b, aIn ? lo : hi)
  }
  for (let s = 0; s + 1 < points.length; s++) {
    const a = points[s]
    const b = points[s + 1]
    const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / SCAN_STEP_MM))
    let prev = a
    let prevIn = inside(a)
    if (prevIn && !run) run = [a]
    for (let k = 1; k <= n; k++) {
      const cur = k === n ? b : lerp2(a, b, k / n)
      const curIn = inside(cur)
      if (prevIn && !curIn) {
        run!.push(cross(prev, cur, true))
        runs.push(run!)
        run = null
      } else if (!prevIn && curIn) {
        run = [cross(prev, cur, false)]
      }
      prev = cur
      prevIn = curIn
    }
    // vertice interior de la polilinea que queda adentro: se conserva.
    if (run && prevIn) run.push(b)
  }
  if (run && run.length >= 2) runs.push(run)
  return runs
}

// El worker recalcula con cada slider, pero la pieza y el margen casi nunca
// cambian entre un pedido y el siguiente: se guarda la ultima zona.
let cache: { key: string; region: Paths64 } | null = null

export function createMarginClip(sheet: Boundary, margin: number): MarginClip {
  const inside = ([x, z]: Vec2) =>
    pointInBoundary(x, z, sheet) && distanceToBoundaryEdges(x, z, sheet) >= margin
  let region: Paths64 | null = null
  const getRegion = () => {
    if (region) return region
    const key = `${margin}|${JSON.stringify(sheet)}`
    if (!cache || cache.key !== key) cache = { key, region: allowedRegion(sheet, margin) }
    return (region = cache.region)
  }
  return {
    clip(shapes, minFeature) {
      const out: ClipShape[] = []
      for (const s of shapes) {
        if (s.closed && s.points.length >= 3) {
          const parts = Clipper.Intersect([toPath(s.points)], getRegion(), FillRule.NonZero)
          for (const path of parts) {
            const points = fromPath(path)
            if (points.length < 3 || polygonArea(points) < minFeature * minFeature) continue
            // control con la regla exacta (1 micron de tolerancia por redondeo).
            const ok = points.every(
              ([x, z]) =>
                pointInBoundary(x, z, sheet) &&
                distanceToBoundaryEdges(x, z, sheet) >= margin - 1e-3,
            )
            if (ok) out.push({ points, closed: true })
          }
        } else if (!s.closed && s.points.length >= 2) {
          for (const points of clipPolyline(s.points, inside))
            if (polylineLength(points, false) >= minFeature) out.push({ points, closed: false })
        }
      }
      return out
    },
  }
}
