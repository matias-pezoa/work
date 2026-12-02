/**
 * Recorte booleano de solapes entre modulos (familia `module`, opcion
 * `moduleBoolean`): cuando un modulo nuevo se acerca a uno ya colocado a
 * menos de la separacion de modulo, en vez de achicarlo o descartarlo se le
 * RESTA la zona a menos de esa separacion del vecino. Entre ambos queda
 * siempre exactamente la separacion pedida; el primero en colocarse queda
 * entero.
 *
 * Distancias medidas como en `createBridgeGuard` (laserPattern.ts): un corte
 * abierto quema kerf/2 a cada lado y se suma; un calado cerrado ya esta
 * compensado hacia adentro, su borde disenado es el real.
 *
 * - Lineas: `clipPolyline` (marginClip.ts) con la regla exacta de distancia.
 * - Calados: diferencia de Clipper2 contra la union de "capsulas" alrededor
 *   de los tramos vecinos (solo union/diferencia de poligonos cerrados: el
 *   resto de clipper2-js 1.2.4 no es confiable, ver marginClip.ts).
 */
import { Clipper, FillRule, type Paths64 } from 'clipper2-js'
import { segmentDistance } from './laserPattern'
import { clipPolyline } from './marginClip'
import { distanceToSegment, polygonArea, polylineLength, type Vec2 } from './polygon'

const SCALE = 1000
const CAP_SIDES = 24
/** Celda de la grilla de busqueda (mm). */
const CELL = 4

interface Seg {
  a: Vec2
  b: Vec2
  open: boolean
}

export interface BoolShape {
  points: Vec2[]
  closed: boolean
}

export interface OverlapClipper {
  /** Resta a `shapes` la zona a menos de la separacion de lo ya colocado. */
  clip(shapes: readonly BoolShape[], minFeature: number): BoolShape[]
  /** Registra lo que finalmente se corto, para recortar a los siguientes. */
  add(shapes: readonly BoolShape[]): void
}

const toPath = (pts: readonly Vec2[]) =>
  pts.map(([x, z]) => ({ x: Math.round(x * SCALE), y: Math.round(z * SCALE) }))

/** Poligono circunscrito a la capsula de radio r alrededor de [a, b]. */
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

function segmentsOf(s: BoolShape): Seg[] {
  const out: Seg[] = []
  const n = s.points.length
  for (let k = 0; k + 1 < n; k++)
    out.push({ a: s.points[k], b: s.points[k + 1], open: !s.closed })
  if (s.closed && n > 2) out.push({ a: s.points[n - 1], b: s.points[0], open: false })
  return out
}

/**
 * @param gap separacion de modulo (mm, ya >= puente).
 * @param kerf ancho del haz (mm).
 */
export function createOverlapClipper(gap: number, kerf: number): OverlapClipper {
  const grid = new Map<string, Seg[]>()
  const key = (i: number, j: number) => `${i},${j}`
  // distancia minima entre ejes: separacion + kerf/2 por cada corte abierto.
  const need = (aOpen: boolean, bOpen: boolean) =>
    gap + (aOpen ? kerf / 2 : 0) + (bOpen ? kerf / 2 : 0)
  const reach = gap + kerf

  const near = (pts: readonly Vec2[]): Seg[] => {
    let minX = Infinity
    let maxX = -Infinity
    let minZ = Infinity
    let maxZ = -Infinity
    for (const [x, z] of pts) {
      minX = Math.min(minX, x)
      maxX = Math.max(maxX, x)
      minZ = Math.min(minZ, z)
      maxZ = Math.max(maxZ, z)
    }
    const found = new Set<Seg>()
    for (
      let i = Math.floor((minX - reach) / CELL);
      i <= Math.floor((maxX + reach) / CELL);
      i++
    )
      for (
        let j = Math.floor((minZ - reach) / CELL);
        j <= Math.floor((maxZ + reach) / CELL);
        j++
      )
        for (const s of grid.get(key(i, j)) ?? []) found.add(s)
    return [...found]
  }

  return {
    clip(shapes, minFeature) {
      const out: BoolShape[] = []
      for (const s of shapes) {
        const open = !s.closed
        const others = near(s.points)
        const mine = segmentsOf(s)
        // sin vecinos a menos de la separacion: queda entero.
        const touches = others.some((o) =>
          mine.some(
            (m) => segmentDistance(m.a, m.b, o.a, o.b) < need(open, o.open) - 1e-9,
          ),
        )
        if (!touches) {
          out.push(s)
          continue
        }
        if (open) {
          const inside = (p: Vec2) =>
            others.every(
              (o) => distanceToSegment(p[0], p[1], o.a, o.b) >= need(true, o.open),
            )
          for (const points of clipPolyline(s.points, inside))
            if (polylineLength(points, false) >= minFeature)
              out.push({ points, closed: false })
        } else {
          const caps = others.map((o) => toPath(capsule(o.a, o.b, need(false, o.open))))
          const band = Clipper.Union(caps as Paths64, undefined, FillRule.NonZero)
          for (const path of Clipper.Difference(
            [toPath(s.points)],
            band,
            FillRule.NonZero,
          )) {
            const points = path.map((p) => [p.x / SCALE, p.y / SCALE] as const)
            if (points.length >= 3 && polygonArea(points) >= minFeature * minFeature)
              out.push({ points, closed: true })
          }
        }
      }
      return out
    },
    add(shapes) {
      for (const s of shapes)
        for (const seg of segmentsOf(s)) {
          const i0 = Math.floor(Math.min(seg.a[0], seg.b[0]) / CELL)
          const i1 = Math.floor(Math.max(seg.a[0], seg.b[0]) / CELL)
          const j0 = Math.floor(Math.min(seg.a[1], seg.b[1]) / CELL)
          const j1 = Math.floor(Math.max(seg.a[1], seg.b[1]) / CELL)
          for (let i = i0; i <= i1; i++)
            for (let j = j0; j <= j1; j++) {
              const list = grid.get(key(i, j))
              if (list) list.push(seg)
              else grid.set(key(i, j), [seg])
            }
        }
    },
  }
}
