import { polygonBounds, polygonSignedArea, type Vec2 } from './polygon'

/** Harmonic deformation of a rectangular grid onto an outer contour. */
export function createContourWarp(
  outer: readonly Vec2[],
): (x: number, y: number) => Vec2 {
  const b = polygonBounds(outer)
  const w = b.maxX - b.minX
  const h = b.maxZ - b.minZ
  if (outer.length < 3 || w < 1e-6 || h < 1e-6) return (x, y) => [x, y]
  const ring = polygonSignedArea(outer) < 0 ? [...outer].reverse() : [...outer]
  let start = 0
  ring.forEach((p, i) => {
    if (
      Math.hypot(p[0] - b.minX, p[1] - b.minZ) <
      Math.hypot(ring[start][0] - b.minX, ring[start][1] - b.minZ)
    )
      start = i
  })
  const points = [...ring.slice(start), ...ring.slice(0, start)]
  const lengths = [0]
  for (let i = 0; i < points.length; i++) {
    const a = points[i],
      c = points[(i + 1) % points.length]
    lengths.push(lengths[i] + Math.hypot(c[0] - a[0], c[1] - a[1]))
  }
  const perimeter = lengths[lengths.length - 1]
  if (perimeter < 1e-6) return (x, y) => [x, y]
  const boundary = (t: number): Vec2 => {
    const d = t * perimeter
    let i = 0
    while (i < points.length - 1 && lengths[i + 1] < d) i++
    const a = points[i],
      c = points[(i + 1) % points.length]
    const f = (d - lengths[i]) / Math.max(lengths[i + 1] - lengths[i], 1e-9)
    return [a[0] + f * (c[0] - a[0]), a[1] + f * (c[1] - a[1])]
  }
  const n = 32
  const size = n + 1
  const xs = new Float64Array(size * size)
  const ys = new Float64Array(size * size)
  const rectPerimeter = 2 * (w + h)
  for (let j = 0; j <= n; j++)
    for (let i = 0; i <= n; i++) {
      const u = i / n,
        v = j / n,
        k = j * size + i
      let p: Vec2 = [b.minX + u * w, b.minZ + v * h]
      if (j === 0) p = boundary((u * w) / rectPerimeter)
      else if (i === n) p = boundary((w + v * h) / rectPerimeter)
      else if (j === n) p = boundary((w + h + (1 - u) * w) / rectPerimeter)
      else if (i === 0) p = boundary((2 * w + h + (1 - v) * h) / rectPerimeter)
      xs[k] = p[0]
      ys[k] = p[1]
    }
  for (let iteration = 0; iteration < 600; iteration++) {
    let delta = 0
    for (let j = 1; j < n; j++)
      for (let i = 1; i < n; i++) {
        const k = j * size + i
        const x = (xs[k - 1] + xs[k + 1] + xs[k - size] + xs[k + size]) / 4
        const y = (ys[k - 1] + ys[k + 1] + ys[k - size] + ys[k + size]) / 4
        delta = Math.max(delta, Math.abs(x - xs[k]), Math.abs(y - ys[k]))
        xs[k] = x
        ys[k] = y
      }
    if (delta < 1e-5) break
  }
  return (x, y) => {
    const u = ((x - b.minX) / w) * n,
      v = ((y - b.minZ) / h) * n
    const i = Math.max(0, Math.min(n - 1, Math.floor(u)))
    const j = Math.max(0, Math.min(n - 1, Math.floor(v)))
    const a = u - i,
      c = v - j,
      k = j * size + i
    const sample = (values: Float64Array) =>
      (1 - c) * ((1 - a) * values[k] + a * values[k + 1]) +
      c * ((1 - a) * values[k + size] + a * values[k + size + 1])
    return [sample(xs), sample(ys)]
  }
}
