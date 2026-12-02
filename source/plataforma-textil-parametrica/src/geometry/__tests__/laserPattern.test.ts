import { describe, expect, it } from 'vitest'
import * as THREE from 'three'
import {
  buildLaserCut,
  DEFAULT_LASER,
  hingeAsModule,
  type CutPath,
  type LaserParams,
} from '../laserCut'
import { createAttractor, type Attractor } from '../attractionField'
import {
  HINGE_LABELS,
  segmentDistance,
  symmetrizeAttractors,
  type HingePattern,
} from '../laserPattern'
import { buildSwatchSheet, SWATCH_SPACINGS_MM } from '../laserSwatch'
import { distanceToBoundaryEdges, pointInBoundary, type Vec2 } from '../polygon'

const params = (patch: Partial<LaserParams>): LaserParams => ({
  ...DEFAULT_LASER,
  ...patch,
})

const center: Attractor[] = [
  createAttractor(new THREE.Vector3(0, 0, 0), {
    radius: 14,
    strength: 1,
    falloff: 'linear',
  }),
]

const edges = (p: CutPath): [Vec2, Vec2][] => {
  const out: [Vec2, Vec2][] = []
  for (let i = 1; i < p.points.length; i++) out.push([p.points[i - 1], p.points[i]])
  if (p.closed) out.push([p.points[p.points.length - 1], p.points[0]])
  return out
}

/**
 * Material real minimo entre trazos interiores de DISTINTOS elementos: el
 * gap del archivo menos kerf/2 por cada lado abierto. Trazos que se tocan
 * (gap ~0) son partes del mismo elemento (horquillas de la cruz) y se ignoran.
 */
function minRealBridge(paths: CutPath[], kerf: number): number {
  const interior = paths.filter((p) => p.layer !== 'contorno')
  const boxes = interior.map((p) => {
    const xs = p.points.map((q) => q[0])
    const zs = p.points.map((q) => q[1])
    return [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)]
  })
  let best = Infinity
  for (let i = 0; i < interior.length; i++) {
    for (let j = i + 1; j < interior.length; j++) {
      const a = boxes[i]
      const b = boxes[j]
      if (a[0] > b[1] + 10 || b[0] > a[1] + 10 || a[2] > b[3] + 10 || b[2] > a[3] + 10)
        continue
      let d = Infinity
      for (const [p, q] of edges(interior[i]))
        for (const [r, s] of edges(interior[j]))
          d = Math.min(d, segmentDistance(p, q, r, s))
      if (d < 0.05) continue
      const real =
        d - (interior[i].closed ? 0 : kerf / 2) - (interior[j].closed ? 0 : kerf / 2)
      best = Math.min(best, real)
    }
  }
  return best
}

describe('bisagra kerf', () => {
  const patterns = Object.keys(HINGE_LABELS) as HingePattern[]

  for (const pattern of patterns) {
    describe(pattern, () => {
      const kerf = 0.2
      const p = params({
        family: 'hinge',
        hingePattern: pattern,
        distribution: 'full',
        kerfMm: kerf,
        minBridgeMm: 1.5,
        sheetWidthMm: 200,
        sheetHeightMm: 140,
      })
      const r = buildLaserCut(center, p)

      it('genera cortes en toda la pieza', () => {
        expect(r.calados + r.cortes).toBeGreaterThan(10)
      })

      it('respeta el puente real entre elementos vecinos', () => {
        expect(minRealBridge(r.paths, kerf)).toBeGreaterThanOrEqual(1.5 - 1e-6)
      })

      it('nada se acerca al borde a menos del margen', () => {
        for (const path of r.paths.filter((x) => x.layer !== 'contorno'))
          for (const [x, z] of path.points) {
            expect(pointInBoundary(x, z, r.sheet)).toBe(true)
            expect(distanceToBoundaryEdges(x, z, r.sheet)).toBeGreaterThanOrEqual(
              p.edgeMarginMm - 1e-6,
            )
          }
      })
    })
  }

  it('la separacion entre filas nunca baja de puente + kerf en cortes rectos', () => {
    const r = buildLaserCut(
      [],
      params({
        family: 'hinge',
        distribution: 'uniform',
        hingeSpacingMm: 0.5,
        minBridgeMm: 2,
        kerfMm: 0.3,
      }),
    )
    expect(r.limitedByBridge).toBeGreaterThan(0)
    expect(minRealBridge(r.paths, 0.3)).toBeGreaterThanOrEqual(2 - 1e-6)
  })

  it('el campo achica el puente: cortes mas largos cerca del atractor', () => {
    const r = buildLaserCut(
      center,
      params({ family: 'hinge', distribution: 'full', kerfMm: 0 }),
    )
    const cuts = r.paths.filter((x) => x.layer === 'corte')
    const len = (c: CutPath) => Math.abs(c.points[1][0] - c.points[0][0])
    const mid = (c: CutPath) =>
      Math.hypot((c.points[0][0] + c.points[1][0]) / 2, c.points[0][1])
    const near = cuts.filter((c) => mid(c) < 20)
    const far = cuts.filter((c) => mid(c) > 120)
    expect(Math.max(...near.map(len))).toBeGreaterThan(Math.max(...far.map(len)))
  })

  // regresion: con fieltro (puente 3 mm) y separacion 2.5 mm, las figuras
  // cerradas no entraban y la pieza quedaba vacia.
  it('con el material y los valores por defecto todos los patrones cortan', () => {
    for (const hingePattern of Object.keys(HINGE_LABELS) as HingePattern[]) {
      const r = buildLaserCut(
        [],
        params({ family: 'hinge', hingePattern, distribution: 'uniform' }),
      )
      expect(r.calados + r.cortes, hingePattern).toBeGreaterThan(10)
    }
  })
})

describe('disposicion radial', () => {
  it('bisagra recta curvada: los cortes quedan sobre anillos alrededor del centro', () => {
    const r = buildLaserCut(
      [],
      params({
        family: 'hinge',
        distribution: 'uniform',
        layout: 'radial',
        radialStartMm: 20,
        kerfMm: 0,
      }),
    )
    const cuts = r.paths.filter((x) => x.layer === 'corte')
    expect(cuts.length).toBeGreaterThan(20)
    // cada corte curvado esta a radio ~constante (es un arco, no una recta)
    for (const c of cuts.slice(0, 50)) {
      const radii = c.points.map(([x, z]) => Math.hypot(x, z))
      expect(Math.max(...radii) - Math.min(...radii)).toBeLessThan(0.5)
    }
    expect(minRealBridge(r.paths, 0)).toBeGreaterThanOrEqual(
      DEFAULT_LASER.minBridgeMm - 1e-6,
    )
  })

  it('el calado radial respeta el puente', () => {
    const r = buildLaserCut(center, params({ layout: 'radial', kerfMm: 0 }))
    expect(r.calados).toBeGreaterThan(10)
    expect(minRealBridge(r.paths, 0)).toBeGreaterThanOrEqual(
      DEFAULT_LASER.minBridgeMm - 1e-6,
    )
  })
})

describe('simetria', () => {
  it('copia los atractores por el grupo (rotacion N, caleidoscopio 2N)', () => {
    const c = { x: 0, z: 0 }
    expect(symmetrizeAttractors(center, 'rotational', 5, c)).toHaveLength(5)
    expect(symmetrizeAttractors(center, 'kaleido', 4, c)).toHaveLength(8)
    expect(symmetrizeAttractors(center, 'mirrorXZ', 4, c)).toHaveLength(4)
  })

  it('espejo: un atractor de un lado produce cortes a ambos lados, reflejados', () => {
    const side = [
      createAttractor(new THREE.Vector3(-8, 0, 0), { radius: 4, falloff: 'linear' }),
    ]
    const r = buildLaserCut(side, params({ symmetry: 'mirrorX', kerfMm: 0 }))
    const centroids = r.paths
      .filter((p) => p.layer === 'calado')
      .map((p) => p.points.reduce((s, q) => s + q[0], 0) / p.points.length)
    const left = centroids.filter((x) => x < -1).length
    const right = centroids.filter((x) => x > 1).length
    expect(left).toBeGreaterThan(0)
    expect(right).toBe(left)
  })
})

describe('modulo personalizado', () => {
  it('repite el modulo y respeta el puente entre celdas', () => {
    const r = buildLaserCut(
      center,
      params({ family: 'module', distribution: 'full', kerfMm: 0.2 }),
    )
    expect(r.cortes).toBeGreaterThan(20)
    expect(minRealBridge(r.paths, 0.2)).toBeGreaterThanOrEqual(
      DEFAULT_LASER.minBridgeMm - 1e-6,
    )
  })

  it('un modulo cerrado genera calados', () => {
    const r = buildLaserCut(
      center,
      params({
        family: 'module',
        module: {
          paths: [
            {
              points: [
                [-0.5, 0],
                [0, -0.5],
                [0.5, 0],
                [0, 0.5],
              ],
              closed: true,
            },
          ],
        },
      }),
    )
    expect(r.calados).toBeGreaterThan(0)
    expect(r.openAreaMm2).toBeGreaterThan(0)
  })

  it('cualquier patron de bisagra sirve de punto de partida, dentro de la celda', () => {
    for (const hingePattern of Object.keys(HINGE_LABELS) as HingePattern[]) {
      const m = hingeAsModule(params({ hingePattern }))
      expect(m.paths.length).toBeGreaterThan(0)
      for (const s of m.paths)
        for (const [u, v] of s.points) {
          expect(Math.abs(u)).toBeLessThanOrEqual(0.5)
          expect(Math.abs(v)).toBeLessThanOrEqual(0.5)
        }
    }
  })
})

describe('kerf', () => {
  it('sin compensar, el contorno es el disenado', () => {
    const r = buildLaserCut([], params({ kerfCompensation: false, kerfMm: 0.5 }))
    expect(r.bounds.maxX - r.bounds.minX).toBeCloseTo(DEFAULT_LASER.sheetWidthMm, 6)
  })
})

describe('muestrario', () => {
  it('una tarjeta por separacion, con agujero, rotulos y contorno', () => {
    const sheet = buildSwatchSheet(params({ family: 'hinge' }), 'spacing')
    expect(sheet.cards).toBe(SWATCH_SPACINGS_MM.length)
    expect(sheet.paths.filter((p) => p.layer === 'contorno')).toHaveLength(sheet.cards)
    expect(sheet.labels).toHaveLength(2 * sheet.cards)
    expect(sheet.paths.filter((p) => p.layer === 'corte').length).toBeGreaterThan(
      sheet.cards,
    )
  })

  it('variante de patrones: una tarjeta por patron', () => {
    const sheet = buildSwatchSheet(params({ family: 'hinge' }), 'patterns')
    expect(sheet.cards).toBe(Object.keys(HINGE_LABELS).length)
  })
})

describe('desfase de grilla', () => {
  it('desplaza el patron en ambos ejes y no modifica la disposicion radial', () => {
    const base = params({ family: 'perforation', distribution: 'uniform' })
    const original = buildLaserCut([], base)
    const shifted = buildLaserCut([], { ...base, gridOffsetXMm: 2, gridOffsetYMm: -3 })
    expect(shifted.paths).not.toEqual(original.paths)
    const radial = { ...base, layout: 'radial' as const }
    expect(
      buildLaserCut([], { ...radial, gridOffsetXMm: 2, gridOffsetYMm: -3 }).paths,
    ).toEqual(buildLaserCut([], radial).paths)
  })
})

describe('opciones del modulo en ambas densidades', () => {
  it('aplica el desfase de filas con densidad adaptativa', () => {
    const base = params({
      family: 'module',
      distribution: 'uniform',
      moduleAdaptive: true,
      moduleStagger: 0,
    })
    const a = buildLaserCut([], base)
    const b = buildLaserCut([], { ...base, moduleStagger: 0.5 })
    expect(a.paths.length).toBeGreaterThan(1)
    expect(b.paths.length).toBeGreaterThan(1)
    expect(b.paths).not.toEqual(a.paths)
  })
  it('ancla la grilla fija al primer atractor puntual', () => {
    const att = [
      createAttractor(new THREE.Vector3(0.37, 0, 0.23), {
        radius: 14,
        strength: 1,
        falloff: 'linear',
      }),
    ]
    const base = params({
      family: 'module',
      distribution: 'uniform',
      moduleAdaptive: false,
      moduleAnchor: false,
    })
    const a = buildLaserCut(att, base)
    const b = buildLaserCut(att, { ...base, moduleAnchor: true })
    expect(b.paths.length).toBeGreaterThan(1)
    expect(b.paths).not.toEqual(a.paths)
  })
})

describe('separacion independiente de modulos', () => {
  for (const adaptive of [false, true]) {
    it('controla ambos ejes con densidad adaptativa ' + adaptive, () => {
      const base = params({
        family: 'module',
        distribution: 'uniform',
        moduleAdaptive: adaptive,
        moduleSeparateGaps: true,
        moduleGapMm: 3,
        moduleGapYMm: 3,
        moduleStagger: 0,
        moduleSizeFar: 1,
        moduleSizeNear: 1,
      })
      const cuts = (p: LaserParams) =>
        buildLaserCut([], p).paths.filter((p) => p.layer !== 'contorno')
      const centers = (paths: ReturnType<typeof cuts>, axis: 0 | 1) =>
        new Set(
          paths.map((p) => {
            const values = p.points.map((q) => q[axis])
            return ((Math.min(...values) + Math.max(...values)) / 2).toFixed(3)
          }),
        )
      const original = cuts(base)
      const horizontal = cuts({ ...base, moduleGapMm: 18 })
      const vertical = cuts({ ...base, moduleGapYMm: 18 })
      expect(horizontal.length).toBeLessThan(original.length)
      expect(vertical.length).toBeLessThan(original.length)
      expect(centers(horizontal, 1)).toEqual(centers(original, 1))
      expect(centers(vertical, 0)).toEqual(centers(original, 0))
    })
  }
})

describe('centro del modulo anclado', () => {
  for (const adaptive of [false, true]) {
    it(
      'centra el dibujo en el atractor e ignora el desplazamiento de grilla: ' + adaptive,
      () => {
        const att = [
          createAttractor(new THREE.Vector3(0.37, 0, 0.23), {
            radius: 14,
            strength: 1,
            falloff: 'linear',
          }),
        ]
        const p = params({
          family: 'module',
          distribution: 'uniform',
          moduleAdaptive: adaptive,
          moduleAnchor: true,
          moduleProportional: false,
          moduleSizeFar: 1,
          moduleSizeNear: 1,
          kerfCompensation: false,
          moduleStagger: 0,
          module: {
            paths: [
              {
                points: [
                  [0.1, 0.1],
                  [0.4, 0.1],
                  [0.4, 0.4],
                  [0.1, 0.4],
                ],
                closed: true,
              },
            ],
          },
        })
        const result = buildLaserCut(att, p)
        const shifted = buildLaserCut(att, { ...p, gridOffsetXMm: 7, gridOffsetYMm: -5 })
        expect(shifted.paths).toEqual(result.paths)
        expect(
          result.paths.some((path) => {
            if (path.layer === 'contorno') return false
            const xs = path.points.map((q) => q[0]),
              ys = path.points.map((q) => q[1])
            return (
              Math.abs((Math.min(...xs) + Math.max(...xs)) / 2 - 3.7) < 1e-5 &&
              Math.abs((Math.min(...ys) + Math.max(...ys)) / 2 - 2.3) < 1e-5
            )
          }),
        ).toBe(true)
      },
    )
  }
})

describe('separacion negativa', () => {
  for (const adaptive of [false, true]) {
    it('admite intercalar modulos sin achicar sus trazos: ' + adaptive, () => {
      const p = params({
        family: 'module',
        distribution: 'uniform',
        moduleAdaptive: adaptive,
        moduleSeparateGaps: true,
        moduleGapMm: 0,
        moduleGapYMm: 0,
        moduleSizeNear: 1,
        moduleSizeFar: 1,
        moduleStagger: 0.5,
        kerfCompensation: false,
        moduleProportional: false,
        module: {
          paths: [
            {
              points: [
                [-0.4, -0.4],
                [0.4, 0.4],
              ],
              closed: false,
            },
          ],
        },
      })
      const baseline = buildLaserCut([], p)
      const r = buildLaserCut([], { ...p, moduleGapMm: -2, moduleGapYMm: -2 })
      const cuts = r.paths.filter((q) => q.layer === 'corte')
      expect(cuts.length).toBeGreaterThan(0)
      expect(r.paths).not.toEqual(baseline.paths)
      for (const cut of cuts) {
        const a = cut.points[0],
          b = cut.points[cut.points.length - 1]
        expect(Math.hypot(b[0] - a[0], b[1] - a[1])).toBeCloseTo(
          Math.hypot(13 * 0.8, 11 * 0.8),
          4,
        )
      }
    })
  }
})

describe('orientacion desde el atractor visible', () => {
  for (const mode of ['fixed', 'adaptive', 'warped']) {
    it('apunta al atractor con grilla ' + mode, () => {
      const att = [
        createAttractor(new THREE.Vector3(-2.3, 0, 1.1), {
          radius: 100,
          strength: 1,
          falloff: 'linear',
        }),
      ]
      const outer: Vec2[] = Array.from({ length: 64 }, (_, i) => [
        100 * Math.cos((i * Math.PI) / 32),
        80 * Math.sin((i * Math.PI) / 32),
      ])
      const r = buildLaserCut(
        att,
        params({
          family: 'module',
          distribution: 'uniform',
          moduleAnchor: true,
          alignToField: true,
          moduleAdaptive: mode === 'adaptive',
          gridFitContour: mode === 'warped',
          moduleProportional: false,
          moduleSizeNear: 1,
          moduleSizeFar: 1,
          kerfCompensation: false,
          module: {
            paths: [
              {
                points: [
                  [-0.1, 0],
                  [0.1, 0],
                ],
                closed: false,
              },
            ],
          },
        }),
        { boundary: { outer, holes: [] } },
      )
      let checked = 0
      for (const path of r.paths.filter((p) => p.layer === 'corte')) {
        const a = path.points[0],
          b = path.points[path.points.length - 1]
        const mx = (a[0] + b[0]) / 2,
          my = (a[1] + b[1]) / 2
        const dx = -23 - mx,
          dy = 11 - my
        if (Math.hypot(dx, dy) < 5) continue
        const vx = b[0] - a[0],
          vy = b[1] - a[1]
        const error =
          Math.abs(vx * dy - vy * dx) / (Math.hypot(vx, vy) * Math.hypot(dx, dy))
        expect(error).toBeLessThan(0.04)
        checked++
      }
      expect(checked).toBeGreaterThan(5)
    })
  }
})
