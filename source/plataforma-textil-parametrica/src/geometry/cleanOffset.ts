/**
 * Compensacion de kerf de un calado SIN autointersecciones. `offsetPolygon`
 * (inglete, polygon.ts) achica bien la mayoria de las formas, pero en puntas
 * muy agudas (la "botella" de la bisagra, poligonos finos) el lado hacia
 * adentro se da vuelta y el contorno se cruza a si mismo: el laser cortaria
 * un lazo de mas. Si pasa, se limpia con la union de Clipper2 (FillRule
 * Positive: solo queda el area real, los lazos invertidos se descartan).
 * Solo union de poligonos cerrados: el resto de clipper2-js 1.2.4 no es
 * confiable (ver marginClip.ts).
 */
import { Clipper, FillRule, type Paths64 } from 'clipper2-js'
import { offsetPolygon, polygonArea, polygonSignedArea, type Vec2 } from './polygon'

const SCALE = 1000

const orient = (a: Vec2, b: Vec2, c: Vec2) =>
  (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])

/** true si dos aristas no vecinas del poligono cerrado se cruzan. */
export function selfIntersects(points: readonly Vec2[]): boolean {
  const n = points.length
  for (let i = 0; i < n; i++) {
    const a = points[i]
    const b = points[(i + 1) % n]
    for (let j = i + 2; j < n; j++) {
      if (i === 0 && j === n - 1) continue // vecinas por el cierre
      const c = points[j]
      const d = points[(j + 1) % n]
      const o1 = orient(a, b, c)
      const o2 = orient(a, b, d)
      const o3 = orient(c, d, a)
      const o4 = orient(c, d, b)
      if (o1 * o2 < 0 && o3 * o4 < 0) return true
    }
  }
  return false
}

/**
 * Offset de un poligono cerrado (negativo = achica) que devuelve siempre
 * poligonos simples. Normalmente uno; puede ser ninguno (el calado
 * desaparece) o varios (una cintura muy angosta se corta en dos).
 * Descarta pedazos de menos de `minArea`.
 */
export function offsetPolygonClean(
  points: readonly Vec2[],
  distance: number,
  minArea = 0,
): Vec2[][] {
  const out = offsetPolygon(points, distance)
  if (out.length < 3) return []
  if (!selfIntersects(out)) return polygonArea(out) >= minArea ? [out] : []
  const ccw = polygonSignedArea(out) >= 0 ? out : [...out].reverse()
  const path = ccw.map(([x, z]) => ({
    x: Math.round(x * SCALE),
    y: Math.round(z * SCALE),
  }))
  return Clipper.Union([path] as Paths64, undefined, FillRule.Positive)
    .map((p) => p.map((q): Vec2 => [q.x / SCALE, q.y / SCALE]))
    .filter((p) => p.length >= 3 && polygonArea(p) >= minArea)
}
