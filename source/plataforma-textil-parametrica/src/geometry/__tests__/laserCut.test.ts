import { describe, expect, it } from 'vitest'
import * as THREE from 'three'
import {
  buildLaserCut,
  DEFAULT_LASER,
  MIN_FEATURE_MM,
  type CutPath,
  type LaserParams,
} from '../laserCut'
import { createAttractor, type Attractor } from '../attractionField'
import {
  distanceToBoundaryEdges,
  distanceToSegment,
  offsetPolygon,
  pointInBoundary,
  polygonArea,
  rectBoundary,
  type Boundary,
  type Vec2,
} from '../polygon'

const params = (patch: Partial<LaserParams>): LaserParams => ({
  ...DEFAULT_LASER,
  ...patch,
})

// un atractor grande en el centro: cubre casi toda la pieza de 300x200 mm.
const center: Attractor[] = [
  createAttractor(new THREE.Vector3(0, 0, 0), {
    radius: 14,
    strength: 1,
    falloff: 'linear',
  }),
]

/** Distancia minima entre dos trazos (vertice contra arista, en ambos sentidos). */
function pathDistance(a: CutPath, b: CutPath): number {
  const edges = (p: CutPath): [Vec2, Vec2][] => {
    const out: [Vec2, Vec2][] = []
    for (let i = 1; i < p.points.length; i++) out.push([p.points[i - 1], p.points[i]])
    if (p.closed) out.push([p.points[p.points.length - 1], p.points[0]])
    return out
  }
  let best = Infinity
  for (const [x, z] of a.points)
    for (const [s, e] of edges(b)) best = Math.min(best, distanceToSegment(x, z, s, e))
  for (const [x, z] of b.points)
    for (const [s, e] of edges(a)) best = Math.min(best, distanceToSegment(x, z, s, e))
  return best
}

/** Puente real minimo entre pares de trazos interiores. */
function minInteriorGap(paths: CutPath[]): number {
  const interior = paths.filter((p) => p.layer !== 'contorno')
  let best = Infinity
  for (let i = 0; i < interior.length; i++) {
    for (let j = i + 1; j < interior.length; j++) {
      // descarta pares lejanos rapido por su primer punto
      const [ax, az] = interior[i].points[0]
      const [bx, bz] = interior[j].points[0]
      if (Math.hypot(ax - bx, az - bz) > 80) continue
      best = Math.min(best, pathDistance(interior[i], interior[j]))
    }
  }
  return best
}

describe('polygon: offset y distancias', () => {
  it('offsetPolygon agranda y achica un cuadrado exactamente', () => {
    const sq = rectBoundary(10, 10).outer
    expect(polygonArea(offsetPolygon(sq, 1))).toBeCloseTo(144, 6)
    expect(polygonArea(offsetPolygon(sq, -1))).toBeCloseTo(64, 6)
    // la orientacion no cambia el sentido del offset
    expect(polygonArea(offsetPolygon([...sq].reverse(), 1))).toBeCloseTo(144, 6)
  })

  it('distanceToBoundaryEdges mide contra el contorno y los agujeros', () => {
    const b: Boundary = {
      outer: rectBoundary(100, 100).outer,
      holes: [rectBoundary(20, 20).outer],
    }
    expect(distanceToBoundaryEdges(30, 0, b)).toBeCloseTo(20, 6)
    expect(distanceToBoundaryEdges(45, 0, b)).toBeCloseTo(5, 6)
  })
})

describe('buildLaserCut — comun a todas las familias', () => {
  const families = ['perforation', 'kirigami', 'scales'] as const

  for (const family of families) {
    describe(family, () => {
      const p = params({ family, kerfMm: 0 })
      const r = buildLaserCut(center, p)

      it('genera cortes con un atractor', () => {
        expect(r.calados + r.cortes).toBeGreaterThan(10)
      })

      it('sin atractores no corta nada (la pieza queda entera)', () => {
        const empty = buildLaserCut([], p)
        expect(empty.calados + empty.cortes).toBe(0)
        expect(empty.paths.filter((x) => x.layer === 'contorno')).toHaveLength(1)
      })

      it('respeta el puente minimo entre cortes vecinos', () => {
        expect(minInteriorGap(r.paths)).toBeGreaterThanOrEqual(p.minBridgeMm - 1e-6)
      })

      it('ningun corte se acerca al borde a menos del margen', () => {
        for (const path of r.paths.filter((x) => x.layer !== 'contorno')) {
          for (const [x, z] of path.points) {
            expect(pointInBoundary(x, z, r.sheet)).toBe(true)
            expect(distanceToBoundaryEdges(x, z, r.sheet)).toBeGreaterThanOrEqual(
              p.edgeMarginMm - 1e-6,
            )
          }
        }
      })

      it('es determinista', () => {
        const again = buildLaserCut(center, p)
        expect(again.paths).toEqual(r.paths)
      })

      it('el contorno va al final del orden de corte', () => {
        const firstOutline = r.paths.findIndex((x) => x.layer === 'contorno')
        expect(r.paths.slice(firstOutline).every((x) => x.layer === 'contorno')).toBe(
          true,
        )
      })
    })
  }

  it('respeta el puente aun con kerf: se descuenta el ancho quemado', () => {
    for (const family of families) {
      const kerf = 0.4
      const p = params({ family, kerfMm: kerf, minBridgeMm: 2 })
      const r = buildLaserCut(center, p)
      // calados: ya compensados -> gap del archivo = puente real.
      // cortes abiertos: el haz quema kerf/2 a cada lado -> gap del archivo - kerf.
      const real = minInteriorGap(r.paths) - (family === 'perforation' ? 0 : kerf)
      expect(real).toBeGreaterThanOrEqual(2 - 1e-6)
    }
  })

  it('un contorno importado con agujero: nada se corta dentro del agujero', () => {
    const boundary: Boundary = {
      outer: rectBoundary(300, 200).outer,
      holes: [rectBoundary(60, 60).outer],
    }
    const r = buildLaserCut(center, params({ family: 'perforation' }), { boundary })
    const holeCut = r.paths.filter((x) => x.layer === 'contorno')
    expect(holeCut).toHaveLength(2)
    for (const path of r.paths.filter((x) => x.layer === 'calado')) {
      for (const [x, z] of path.points)
        expect(Math.max(Math.abs(x), Math.abs(z))).toBeGreaterThan(30)
    }
  })
})

describe('kerf', () => {
  it('achica los calados y agranda el contorno', () => {
    const p0 = buildLaserCut(center, params({ family: 'perforation', kerfMm: 0 }))
    const p1 = buildLaserCut(center, params({ family: 'perforation', kerfMm: 0.5 }))
    const area = (r: typeof p0, layer: string) =>
      r.paths
        .filter((x) => x.layer === layer)
        .reduce((s, x) => s + polygonArea(x.points), 0)
    expect(p1.calados).toBe(p0.calados)
    expect(area(p1, 'calado')).toBeLessThan(area(p0, 'calado'))
    expect(area(p1, 'contorno')).toBeGreaterThan(area(p0, 'contorno'))
    // el area calada reportada es la DISENADA, independiente del kerf
    expect(p1.openAreaMm2).toBeCloseTo(p0.openAreaMm2, 6)
  })
})

describe('calado', () => {
  it('ningun calado es menor que el rasgo minimo', () => {
    const r = buildLaserCut(
      center,
      params({ family: 'perforation', perfSizeMin: 0, kerfMm: 0 }),
    )
    for (const path of r.paths.filter((x) => x.layer === 'calado')) {
      expect(Math.sqrt(polygonArea(path.points))).toBeGreaterThan(MIN_FEATURE_MM * 0.5)
    }
    expect(r.skippedBySize).toBeGreaterThan(0)
  })

  it('cerca del atractor los calados son mas grandes que lejos', () => {
    const r = buildLaserCut(center, params({ family: 'perforation', kerfMm: 0 }))
    const calados = r.paths.filter((x) => x.layer === 'calado')
    const dist = (p: CutPath) => {
      const cx = p.points.reduce((s, q) => s + q[0], 0) / p.points.length
      const cz = p.points.reduce((s, q) => s + q[1], 0) / p.points.length
      return Math.hypot(cx, cz)
    }
    const near = calados.filter((p) => dist(p) < 30)
    const far = calados.filter((p) => dist(p) > 90)
    const mean = (ps: CutPath[]) =>
      ps.reduce((s, p) => s + polygonArea(p.points), 0) / ps.length
    expect(near.length).toBeGreaterThan(0)
    expect(far.length).toBeGreaterThan(0)
    expect(mean(near)).toBeGreaterThan(mean(far))
  })
})

describe('auxetico', () => {
  it('cortes rectos alternados horizontal / vertical', () => {
    const r = buildLaserCut(center, params({ family: 'kirigami' }))
    const cuts = r.paths.filter((x) => x.layer === 'corte')
    const horiz = cuts.filter((c) => Math.abs(c.points[0][1] - c.points[1][1]) < 1e-9)
    const vert = cuts.filter((c) => Math.abs(c.points[0][0] - c.points[1][0]) < 1e-9)
    expect(horiz.length + vert.length).toBe(cuts.length)
    expect(horiz.length).toBeGreaterThan(0)
    expect(vert.length).toBeGreaterThan(0)
    expect(cuts.every((c) => !c.closed && c.points.length === 2)).toBe(true)
  })

  it('la bisagra pedida bajo el puente se recorta y se informa', () => {
    const r = buildLaserCut(
      center,
      params({
        family: 'kirigami',
        kiriHingeNearMm: 1,
        kiriHingeFarMm: 1,
        minBridgeMm: 3,
      }),
    )
    expect(r.limitedByBridge).toBeGreaterThan(0)
  })
})

describe('huella de puas', () => {
  const footprints = [
    { x: 0, z: 0, rootRadiusMm: 6 },
    { x: 40, z: 0, rootRadiusMm: 6 },
    { x: 400, z: 0, rootRadiusMm: 6 }, // fuera de la pieza
    { x: 0, z: 2, rootRadiusMm: 6 }, // pegada a la primera: viola el puente
  ]

  it('un calado por pua dentro de la pieza, sin violar el puente', () => {
    const r = buildLaserCut(
      [],
      params({ family: 'footprint', footprintScale: 0.5, kerfMm: 0 }),
      {
        footprints,
        footprintPlaneMm: 300,
      },
    )
    expect(r.calados).toBe(2)
    expect(r.rejectedByEdge).toBe(1)
    expect(r.rejectedByBridge).toBe(1)
    // radio = 6 * 0.5
    const xs = r.paths[0].points.map((p) => p[0])
    expect(Math.max(...xs) - Math.min(...xs)).toBeCloseTo(6, 1)
  })

  it('sin base importada usa el panel cuadrado del modo Volumen', () => {
    const r = buildLaserCut([], params({ family: 'footprint' }), {
      footprints: [],
      footprintPlaneMm: 300,
    })
    expect(r.bounds.maxZ - r.bounds.minZ).toBeCloseTo(300 + DEFAULT_LASER.kerfMm, 6)
  })
})

describe('margen al borde (zona libre para la costura)', () => {
  const att = [
    createAttractor(new THREE.Vector3(0, 0, 0), { radius: 20, falloff: 'linear' }),
  ]
  const nearest = (paths: CutPath[], sheet: Boundary) =>
    Math.min(
      ...paths
        .filter((p) => p.layer !== 'contorno')
        .flatMap((p) => p.points.map(([x, z]) => distanceToBoundaryEdges(x, z, sheet))),
    )

  it('por defecto 20 mm: 1 cm de costura + 1 cm libre', () => {
    expect(DEFAULT_LASER.edgeMarginMm).toBe(20)
  })

  it('un margen de 35 mm se respeta', () => {
    const r = buildLaserCut(att, { ...DEFAULT_LASER, edgeMarginMm: 35 })
    expect(nearest(r.paths, r.sheet)).toBeGreaterThanOrEqual(35 - 1e-6)
  })

  it('con 0 queda el puente de material: ningun calado corta el borde', () => {
    const r = buildLaserCut(att, { ...DEFAULT_LASER, edgeMarginMm: 0 })
    const floor = r.bridgeMm + DEFAULT_LASER.kerfMm / 2
    const d = nearest(r.paths, r.sheet)
    expect(d).toBeGreaterThanOrEqual(floor - 1e-6)
    expect(d).toBeLessThan(20) // y si se acerca mas que el margen por defecto
  })
})

describe('modulo: separacion entre modulos', () => {
  // modulo = cuadrado que llena su caja: la distancia entre vecinos es la separacion.
  const square = {
    paths: [
      {
        points: [
          [-0.5, -0.5],
          [0.5, -0.5],
          [0.5, 0.5],
          [-0.5, 0.5],
        ] as Vec2[],
        closed: true,
      },
    ],
  }
  const params = (gap: number, extra: Partial<LaserParams> = {}): LaserParams => ({
    ...DEFAULT_LASER,
    family: 'module',
    module: square,
    moduleWMm: 20,
    moduleHMm: 20,
    moduleStagger: 0,
    moduleSizeFar: 1,
    moduleSizeNear: 1,
    moduleGapMm: gap,
    alignToField: false,
    distribution: 'full',
    edgeMarginMm: 5,
    ...extra,
  })
  const att = [createAttractor(new THREE.Vector3(0, 0, 0), { radius: 30 })]

  it('8 mm de separacion: los calados vecinos quedan a >= 8 mm', () => {
    const r = buildLaserCut(att, params(8))
    expect(r.calados).toBeGreaterThan(4)
    expect(minInteriorGap(r.paths)).toBeGreaterThanOrEqual(8 - 1e-6)
  })

  it('la grilla se abre: mas separacion = mismos modulos, menos cantidad', () => {
    const a = buildLaserCut(att, params(4))
    const b = buildLaserCut(att, params(20))
    expect(b.calados).toBeLessThan(a.calados)
    // el modulo conserva su tamano: mismo area por calado.
    expect(b.openAreaMm2 / b.calados).toBeCloseTo(a.openAreaMm2 / a.calados, 6)
  })

  it('modulos mas chicos = mas modulos en la pieza', () => {
    const big = buildLaserCut(att, params(4))
    const small = buildLaserCut(att, params(4, { moduleWMm: 10, moduleHMm: 10 }))
    expect(small.calados).toBeGreaterThan(big.calados)
  })

  it('menos que el puente no se acepta: queda el puente', () => {
    const below = buildLaserCut(att, params(0))
    const bridge = buildLaserCut(att, params(DEFAULT_LASER.minBridgeMm))
    expect(below.paths).toEqual(bridge.paths)
  })

  it('girados, sin booleano: se achican y la separacion se cumple', () => {
    const r = buildLaserCut(att, params(6, { moduleRotationDeg: 30 }))
    expect(r.clippedByOverlap).toBe(0)
    expect(minInteriorGap(r.paths)).toBeGreaterThanOrEqual(6 - 1e-6)
  })

  for (const [name, extra] of [
    ['girados 30 grados', { moduleRotationDeg: 30 }],
    ['agrandados 1,6x', { moduleSizeFar: 1.6, moduleSizeNear: 1.6 }],
  ] as [string, Partial<LaserParams>][]) {
    it(`booleano, ${name}: los solapes se recortan dejando la separacion`, () => {
      const on = buildLaserCut(att, params(6, { ...extra, moduleBoolean: true }))
      expect(on.clippedByOverlap).toBeGreaterThan(0)
      expect(minInteriorGap(on.paths)).toBeGreaterThanOrEqual(6 - 1e-3)
    })
  }

  it('booleano, tripode agrandado: brazos recortados, nunca cruzados con otro tripode', () => {
    const gap = 6
    const r = buildLaserCut(
      att,
      params(gap, {
        module: DEFAULT_LASER.module,
        moduleSizeFar: 1.8,
        moduleSizeNear: 1.8,
        moduleBoolean: true,
      }),
    )
    expect(r.clippedByOverlap).toBeGreaterThan(0)
    // agrupa los trazos que se tocan (los brazos de un mismo tripode).
    const cuts = r.paths.filter((p) => p.layer === 'corte')
    const group = cuts.map((_, k) => k)
    const find = (k: number): number => (group[k] === k ? k : (group[k] = find(group[k])))
    for (let i = 0; i < cuts.length; i++)
      for (let j = i + 1; j < cuts.length; j++)
        if (pathDistance(cuts[i], cuts[j]) < 1e-6) group[find(i)] = find(j)
    const size = new Map<number, number>()
    cuts.forEach((_, k) => size.set(find(k), (size.get(find(k)) ?? 0) + 1))
    // un tripode son 2 trazos: un grupo mas grande seria dos tripodes cruzados.
    expect(Math.max(...size.values())).toBeLessThanOrEqual(2)
    // entre tripodes distintos: separacion + kerf entre ejes (el haz quema kerf/2 por lado).
    let best = Infinity
    for (let i = 0; i < cuts.length; i++)
      for (let j = i + 1; j < cuts.length; j++)
        if (find(i) !== find(j)) best = Math.min(best, pathDistance(cuts[i], cuts[j]))
    expect(best).toBeGreaterThanOrEqual(gap + DEFAULT_LASER.kerfMm - 1e-3)
  })
})

describe('modulo: mantener proporcion', () => {
  const square = {
    paths: [
      {
        points: [
          [-0.5, -0.5],
          [0.5, -0.5],
          [0.5, 0.5],
          [-0.5, 0.5],
        ] as Vec2[],
        closed: true,
      },
    ],
  }
  const params = (extra: Partial<LaserParams>): LaserParams => ({
    ...DEFAULT_LASER,
    family: 'module',
    module: square,
    moduleWMm: 20,
    moduleHMm: 8,
    moduleStagger: 0,
    moduleSizeFar: 1,
    moduleSizeNear: 1,
    moduleGapMm: 5,
    alignToField: false,
    distribution: 'full',
    edgeMarginMm: 5,
    kerfCompensation: false,
    ...extra,
  })
  const att = [createAttractor(new THREE.Vector3(0, 0, 0), { radius: 30 })]
  const sizes = (r: ReturnType<typeof buildLaserCut>) =>
    r.paths
      .filter((p) => p.layer === 'calado')
      .map((p) => {
        const xs = p.points.map(([x]) => x)
        const zs = p.points.map(([, z]) => z)
        return [Math.max(...xs) - Math.min(...xs), Math.max(...zs) - Math.min(...zs)]
      })

  it('sin proporcion: el cuadrado se estira a 20 x 8', () => {
    const [w, h] = sizes(buildLaserCut(att, params({})))[0]
    expect(w).toBeCloseTo(20, 6)
    expect(h).toBeCloseTo(8, 6)
  })

  it('con proporcion: el cuadrado sigue cuadrado (20 x 20) y el alto pedido no se usa', () => {
    const r = buildLaserCut(att, params({ moduleProportional: true }))
    for (const [w, h] of sizes(r)) expect(w).toBeCloseTo(h, 6)
    expect(sizes(r)[0][0]).toBeCloseTo(20, 6)
    expect(minInteriorGap(r.paths)).toBeGreaterThanOrEqual(5 - 1e-6)
  })

  it('con proporcion, la grilla se ajusta a la caja real: un modulo angosto deja la separacion en ambos ejes', () => {
    const slim = {
      paths: [
        {
          points: [
            [-0.1, -0.5],
            [0.1, -0.5],
            [0.1, 0.5],
            [-0.1, 0.5],
          ] as Vec2[],
          closed: true,
        },
      ],
    }
    const r = buildLaserCut(att, params({ module: slim, moduleProportional: true }))
    const [w, h] = sizes(r)[0]
    expect(w / h).toBeCloseTo(0.2, 6)
    // entre columnas queda la separacion, no el ancho de la celda de dibujo.
    expect(minInteriorGap(r.paths)).toBeCloseTo(5 + DEFAULT_LASER.kerfMm, 3)
  })
})

describe('modulo: densidad adaptativa', () => {
  const square = {
    paths: [
      {
        points: [
          [-0.5, -0.5],
          [0.5, -0.5],
          [0.5, 0.5],
          [-0.5, 0.5],
        ] as Vec2[],
        closed: true,
      },
    ],
  }
  const params = (extra: Partial<LaserParams>): LaserParams => ({
    ...DEFAULT_LASER,
    family: 'module',
    module: square,
    moduleProportional: true,
    moduleWMm: 30,
    moduleGapMm: 4,
    moduleSizeFar: 0.2,
    moduleSizeNear: 1,
    alignToField: false,
    distribution: 'full',
    sheetWidthMm: 300,
    sheetHeightMm: 300,
    edgeMarginMm: 5,
    ...extra,
  })
  const att = [
    createAttractor(new THREE.Vector3(0, 0, 0), { radius: 10, falloff: 'linear' }),
  ]
  const sides = (r: ReturnType<typeof buildLaserCut>) =>
    r.paths
      .filter((p) => p.layer === 'calado')
      .map(
        (p) =>
          Math.max(...p.points.map(([x]) => x)) - Math.min(...p.points.map(([x]) => x)),
      )

  it('lejos del atractor (modulos chicos) entran muchos mas que con la grilla fija', () => {
    const grid = buildLaserCut(att, params({}))
    const ad = buildLaserCut(att, params({ moduleAdaptive: true }))
    expect(ad.calados).toBeGreaterThan(2 * grid.calados)
  })

  it('mantiene la separacion entre modulos', () => {
    const r = buildLaserCut(att, params({ moduleAdaptive: true }))
    expect(minInteriorGap(r.paths)).toBeGreaterThanOrEqual(4 - 1e-6)
  })

  it('la escala sigue al campo: hay modulos grandes cerca y chicos lejos', () => {
    const s = sides(buildLaserCut(att, params({ moduleAdaptive: true })))
    expect(Math.max(...s)).toBeGreaterThan(20)
    expect(Math.min(...s)).toBeLessThan(10)
  })

  it('es determinista', () => {
    const a = buildLaserCut(att, params({ moduleAdaptive: true }))
    const b = buildLaserCut(att, params({ moduleAdaptive: true }))
    expect(a.paths).toEqual(b.paths)
  })
})

describe('modulo: anclar al atractor', () => {
  const square = {
    paths: [
      {
        points: [
          [-0.5, -0.5],
          [0.5, -0.5],
          [0.5, 0.5],
          [-0.5, 0.5],
        ] as Vec2[],
        closed: true,
      },
    ],
  }
  // atractor en (30, -20) mm, radio 60 mm; los modulos se orientan con el campo.
  const att = [
    createAttractor(new THREE.Vector3(3, 0, -2), { radius: 6, falloff: 'linear' }),
  ]
  const params = (anchor: boolean): LaserParams => ({
    ...DEFAULT_LASER,
    family: 'module',
    module: square,
    moduleProportional: true,
    moduleWMm: 20,
    moduleGapMm: 3,
    moduleSizeFar: 0.3,
    moduleSizeNear: 1,
    moduleRotationDeg: 0,
    alignToField: true,
    moduleAdaptive: true,
    moduleAnchor: anchor,
    distribution: 'full',
    sheetWidthMm: 300,
    sheetHeightMm: 300,
    edgeMarginMm: 5,
    kerfCompensation: false,
  })
  const boxOf = (pts: readonly Vec2[]) => {
    const xs = pts.map(([x]) => x)
    const zs = pts.map(([, z]) => z)
    return {
      cx: (Math.max(...xs) + Math.min(...xs)) / 2,
      cz: (Math.max(...zs) + Math.min(...zs)) / 2,
      w: Math.max(...xs) - Math.min(...xs),
      h: Math.max(...zs) - Math.min(...zs),
    }
  }

  it('hay un modulo centrado en el punto, derecho y del tamano maximo', () => {
    const r = buildLaserCut(att, params(true))
    const atPoint = r.paths
      .filter((p) => p.layer === 'calado')
      .map((p) => boxOf(p.points))
      .find((b) => Math.hypot(b.cx - 30, b.cz + 20) < 1e-6)
    expect(atPoint).toBeDefined()
    // derecho: la caja del cuadrado es el propio cuadrado (20 x 20, sin girar).
    expect(atPoint!.w).toBeCloseTo(20, 6)
    expect(atPoint!.h).toBeCloseTo(20, 6)
  })

  it('sin anclar no queda necesariamente un modulo en el punto; anclado, la separacion se mantiene', () => {
    const r = buildLaserCut(att, params(true))
    expect(minInteriorGap(r.paths)).toBeGreaterThanOrEqual(3 - 1e-6)
    const off = buildLaserCut(att, params(false))
    expect(off.calados).toBeGreaterThan(0)
  })
})
