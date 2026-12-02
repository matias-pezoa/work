import { describe, expect, it } from 'vitest'
import * as THREE from 'three'
import { buildLaserCut, DEFAULT_LASER, type LaserFamily } from '../laserCut'
import { createAttractor } from '../attractionField'
import {
  distanceToBoundaryEdges,
  pointInBoundary,
  polygonArea,
  rectBoundary,
  type Vec2,
} from '../polygon'
import { clipPolyline, createMarginClip } from '../marginClip'

describe('createMarginClip', () => {
  const clip = createMarginClip(rectBoundary(200, 200), 20) // zona: [-80, 80]^2

  it('dos lineas que se cruzan: cada una termina en el margen', () => {
    const out = clip.clip(
      [
        {
          points: [
            [-120, 0],
            [120, 0],
          ],
          closed: false,
        },
        {
          points: [
            [0, -120],
            [0, 120],
          ],
          closed: false,
        },
      ],
      1,
    )
    expect(out).toHaveLength(2)
    for (const s of out)
      for (const [x, z] of s.points)
        expect(Math.max(Math.abs(x), Math.abs(z))).toBeLessThanOrEqual(80)
    expect(Math.abs(out[0].points[0][0])).toBeCloseTo(80, 3)
    expect(Math.abs(out[1].points[0][1])).toBeCloseTo(80, 3)
  })

  it('un calado que cruza el margen queda cerrado y cortado en su linea', () => {
    const [s] = clip.clip(
      [
        {
          points: [
            [70, -10],
            [90, -10],
            [90, 10],
            [70, 10],
          ],
          closed: true,
        },
      ],
      1,
    )
    expect(s.closed).toBe(true)
    expect(polygonArea(s.points)).toBeGreaterThan(195) // 10 x 20 menos ~0,1 mm del lado seguro
    expect(polygonArea(s.points)).toBeLessThanOrEqual(200)
    for (const [x] of s.points) expect(x).toBeLessThanOrEqual(80)
  })

  it('lo que queda entero en la franja del margen o mas chico que el rasgo minimo se descarta', () => {
    const tiny = clip.clip(
      [
        {
          points: [
            [79.5, 0],
            [85, 0],
          ],
          closed: false,
        },
      ],
      1,
    )
    expect(tiny).toHaveLength(0)
    const outside = clip.clip(
      [
        {
          points: [
            [85, -5],
            [95, -5],
            [95, 5],
            [85, 5],
          ],
          closed: true,
        },
      ],
      1,
    )
    expect(outside).toHaveLength(0)
  })
})

describe('clipPolyline', () => {
  it('una polilinea que sale y vuelve a entrar se parte en dos tramos', () => {
    const inside = ([x]: Vec2) => Math.abs(x) <= 10 || Math.abs(x) >= 20
    const runs = clipPolyline(
      [
        [0, 0],
        [30, 0],
      ],
      inside,
    )
    expect(runs).toHaveLength(2)
    expect(runs[0][1][0]).toBeCloseTo(10, 3)
    expect(runs[1][0][0]).toBeCloseTo(20, 3)
    expect(runs[1][1][0]).toBe(30)
  })
})

describe('margen como mascara de recorte (edgeClip)', () => {
  // atractor grande: elementos grandes tambien junto al borde, que cruzan el margen.
  const att = [
    createAttractor(new THREE.Vector3(0, 0, 0), { radius: 400, falloff: 'linear' }),
  ]
  const base = {
    ...DEFAULT_LASER,
    sheetWidthMm: 200,
    sheetHeightMm: 200,
    distribution: 'full' as const,
  }
  const cases: [string, Partial<typeof DEFAULT_LASER>][] = [
    ['calado', { family: 'perforation' }],
    ['escamas', { family: 'scales' }],
    ['auxetico', { family: 'kirigami' }],
    ['bisagra recta', { family: 'hinge', hingePattern: 'straight' }],
    ['bisagra cruz', { family: 'hinge', hingePattern: 'cross' }],
    ['modulo', { family: 'module' as LaserFamily }],
  ]
  for (const [name, patch] of cases) {
    it(`${name}: recorta en vez de eliminar, sin pasar el margen`, () => {
      const off = buildLaserCut(att, { ...base, ...patch, edgeClip: false })
      const on = buildLaserCut(att, { ...base, ...patch, edgeClip: true })
      expect(off.clippedByEdge).toBe(0)
      expect(on.clippedByEdge).toBeGreaterThan(0)
      expect(on.rejectedByEdge).toBeLessThan(off.rejectedByEdge)
      expect(on.cutLengthMm).toBeGreaterThan(off.cutLengthMm)
      for (const p of on.paths.filter((q) => q.layer !== 'contorno'))
        for (const [x, z] of p.points) {
          expect(pointInBoundary(x, z, on.sheet)).toBe(true)
          expect(distanceToBoundaryEdges(x, z, on.sheet)).toBeGreaterThanOrEqual(
            base.edgeMarginMm - 1e-6,
          )
        }
    })
  }

  it('huella de puas no se recorta (cada calado calza con una pua)', () => {
    const footprints = [{ x: 85, z: 0, rootRadiusMm: 6 }]
    const r = buildLaserCut(
      [],
      { ...base, family: 'footprint', edgeClip: true },
      { footprints },
    )
    expect(r.clippedByEdge).toBe(0)
    expect(r.rejectedByEdge).toBe(1)
  })
})
