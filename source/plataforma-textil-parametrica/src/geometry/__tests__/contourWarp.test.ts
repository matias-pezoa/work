import { describe, expect, it } from 'vitest'
import { createContourWarp } from '../contourWarp'
import type { Vec2 } from '../polygon'
import { buildLaserCut, DEFAULT_LASER } from '../laserCut'

describe('contour warp', () => {
  it('deforms complete module paths on an imported contour', () => {
    const outer: Vec2[] = Array.from({ length: 64 }, (_, i) => {
      const a = (i * Math.PI) / 32
      return [100 * Math.cos(a), 80 * Math.sin(a)]
    })
    const input = { boundary: { outer, holes: [] } }
    const params = {
      ...DEFAULT_LASER,
      family: 'module' as const,
      distribution: 'uniform' as const,
      edgeMarginMm: 4,
      kerfCompensation: false,
    }
    const original = buildLaserCut([], params, input)
    const warped = buildLaserCut([], { ...params, gridFitContour: true }, input)
    const cuts = warped.paths.filter((p) => p.layer !== 'contorno')
    expect(cuts.length).toBeGreaterThan(0)
    expect(warped.paths).not.toEqual(original.paths)
    expect(cuts.some((p) => p.points.length > 4)).toBe(true)
    expect(cuts.flatMap((p) => p.points).every((p) => p.every(Number.isFinite))).toBe(
      true,
    )
  })
  it('preserves a rectangle, including reversed winding', () => {
    const rect: Vec2[] = [
      [0, 0],
      [120, 0],
      [120, 80],
      [0, 80],
    ]
    for (const ring of [rect, [...rect].reverse()]) {
      const warp = createContourWarp(ring)
      for (const [x, y] of [
        [0, 0],
        [30, 60],
        [120, 80],
        [60, 40],
      ]) {
        const q = warp(x, y)
        expect(q[0]).toBeCloseTo(x, 4)
        expect(q[1]).toBeCloseTo(y, 4)
      }
    }
  })
  it('maps the full rectangular perimeter onto a curved contour', () => {
    const ring: Vec2[] = Array.from({ length: 128 }, (_, i) => {
      const a = (i * Math.PI) / 64
      return [100 * Math.cos(a), 60 * Math.sin(a)]
    })
    const warp = createContourWarp(ring)
    for (const [x, y] of [
      [-100, 0],
      [100, 0],
      [0, -60],
      [0, 60],
    ]) {
      const p = warp(x, y)
      expect((p[0] / 100) ** 2 + (p[1] / 60) ** 2).toBeCloseTo(1, 2)
    }
    const p = warp(50, 30)
    expect(Number.isFinite(p[0]) && Number.isFinite(p[1])).toBe(true)
    expect(p).not.toEqual([50, 30])
  })
})
