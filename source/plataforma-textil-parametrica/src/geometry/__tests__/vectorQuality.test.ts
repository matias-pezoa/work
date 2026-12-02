import { describe, expect, it } from 'vitest'
import * as THREE from 'three'
import { buildLaserCut, DEFAULT_LASER, MIN_FEATURE_MM, type CutPath } from '../laserCut'
import { HINGE_LABELS } from '../laserPattern'
import { createAttractor } from '../attractionField'
import { polygonArea, polylineLength, type Vec2 } from '../polygon'
import { closeOpenCuts } from '../../io/cloExport'

type Seg = { a: Vec2; b: Vec2; path: number; k: number }
const orient = (a: Vec2, b: Vec2, c: Vec2) =>
  (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
const cross = (p: Seg, q: Seg) => {
  const o1 = orient(p.a, p.b, q.a),
    o2 = orient(p.a, p.b, q.b),
    o3 = orient(q.a, q.b, p.a),
    o4 = orient(q.a, q.b, p.b)
  return o1 * o2 < -1e-12 && o3 * o4 < -1e-12
}
const dseg = (p: Vec2, a: Vec2, b: Vec2) => {
  const dx = b[0] - a[0],
    dz = b[1] - a[1]
  const l = dx * dx + dz * dz
  let t = l ? ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / l : 0
  t = Math.max(0, Math.min(1, t))
  return Math.hypot(a[0] + t * dx - p[0], a[1] + t * dz - p[1])
}
const collinearOverlap = (p: Seg, q: Seg) => {
  const eps = 1e-4
  if (Math.abs(orient(p.a, p.b, q.a)) > eps || Math.abs(orient(p.a, p.b, q.b)) > eps)
    return false
  // proyeccion sobre p: solape de longitud > 0.01
  const dx = p.b[0] - p.a[0],
    dz = p.b[1] - p.a[1]
  const L = Math.hypot(dx, dz)
  if (L < 1e-9) return false
  const t = (v: Vec2) => ((v[0] - p.a[0]) * dx + (v[1] - p.a[1]) * dz) / L
  const lo = Math.max(0, Math.min(t(q.a), t(q.b))),
    hi = Math.min(L, Math.max(t(q.a), t(q.b)))
  return hi - lo > 0.01
}
/** Defectos de un vector de corte (ver los contadores). */
function audit(paths: CutPath[], minClosedArea = MIN_FEATURE_MM * MIN_FEATURE_MM * 0.25) {
  const r = {
    dup: 0,
    tiny: 0,
    shortSeg: 0,
    selfX: 0,
    selfOverlap: 0,
    crossX: 0,
    overlap: 0,
    touchMid: 0,
  }
  const segs: Seg[] = []
  paths.forEach((p, i) => {
    const pts = p.points
    const n = pts.length
    for (let k = 1; k < n; k++)
      if (Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]) < 1e-4) r.dup++
    if (p.layer !== 'contorno') {
      if (
        p.closed
          ? polygonArea(pts) < minClosedArea
          : polylineLength(pts, false) < MIN_FEATURE_MM
      )
        r.tiny++
    }
    const m = p.closed ? n : n - 1
    for (let k = 0; k < m; k++) {
      const a = pts[k],
        b = pts[(k + 1) % n]
      if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 0.02) r.shortSeg++
      segs.push({ a, b, path: i, k })
    }
  })
  const CELL = 4
  const grid = new Map<string, Seg[]>()
  for (const s of segs) {
    const i0 = Math.floor(Math.min(s.a[0], s.b[0]) / CELL),
      i1 = Math.floor(Math.max(s.a[0], s.b[0]) / CELL)
    const j0 = Math.floor(Math.min(s.a[1], s.b[1]) / CELL),
      j1 = Math.floor(Math.max(s.a[1], s.b[1]) / CELL)
    for (let i = i0; i <= i1; i++)
      for (let j = j0; j <= j1; j++) {
        const key = i + ',' + j
        ;(grid.get(key) ?? grid.set(key, []).get(key)!).push(s)
      }
  }
  const seen = new Set<string>()
  for (const list of grid.values())
    for (let x = 0; x < list.length; x++)
      for (let y = x + 1; y < list.length; y++) {
        const p = list[x],
          q = list[y]
        const id =
          p.path < q.path || (p.path === q.path && p.k < q.k)
            ? p.path + ':' + p.k + '|' + q.path + ':' + q.k
            : q.path + ':' + q.k + '|' + p.path + ':' + p.k
        if (seen.has(id)) continue
        seen.add(id)
        if (p.path === q.path) {
          const n = paths[p.path].points.length,
            closed = paths[p.path].closed
          const adj =
            Math.abs(p.k - q.k) === 1 || (closed && Math.abs(p.k - q.k) === n - 1)
          if (adj) {
            if (collinearOverlap(p, q)) r.selfOverlap++
            continue
          }
          if (cross(p, q)) r.selfX++
          else if (collinearOverlap(p, q)) r.selfOverlap++
        } else {
          if (cross(p, q)) r.crossX++
          else if (collinearOverlap(p, q)) r.overlap++
          else {
            // contacto: un extremo de un TRAZO (no de un tramo) sobre el otro = union de diseno; otro contacto = mal
            const ends = (s: Seg) => {
              const P = paths[s.path]
              return P.closed ? [] : [P.points[0], P.points[P.points.length - 1]]
            }
            const touch =
              [p.a, p.b].some((v) => dseg(v, q.a, q.b) < 1e-6) ||
              [q.a, q.b].some((v) => dseg(v, p.a, p.b) < 1e-6)
            if (touch) {
              const designed =
                ends(p).some((v) => dseg(v, q.a, q.b) < 1e-6) ||
                ends(q).some((v) => dseg(v, p.a, p.b) < 1e-6)
              if (!designed) r.touchMid++
            }
          }
        }
      }
  return r
}
/**
 * Calidad de los vectores exportados, en todas las familias y opciones:
 * trazos bien definidos (sin puntos repetidos, tramos de micrones ni cortes
 * mas chicos que el rasgo minimo) y SIN cruces ni solapes, ni de un trazo
 * consigo mismo ni entre trazos distintos (las uniones de diseno — un
 * extremo que llega a otro trazo del mismo elemento — si se permiten).
 * Encontro: bolo autointersectado por el kerf, horquillas de la cruz que
 * iban y volvian por la misma linea, cortes de < 1 mm tras recortar.
 */
describe('vectores limpios: sin cruces, solapes ni trazos degenerados', () => {
  const att = [
    createAttractor(new THREE.Vector3(-3, 0, -2), { radius: 12, falloff: 'linear' }),
    createAttractor(new THREE.Vector3(5, 0, 4), { radius: 8, falloff: 'gaussian' }),
  ]
  const base = {
    ...DEFAULT_LASER,
    sheetWidthMm: 300,
    sheetHeightMm: 300,
    distribution: 'full' as const,
  }
  const cases: [string, object][] = [
    ['perforation', { family: 'perforation' }],
    ['scales', { family: 'scales' }],
    ['kirigami', { family: 'kirigami' }],
    ...Object.keys(HINGE_LABELS).map((h): [string, object] => [
      'hinge:' + h,
      { family: 'hinge', hingePattern: h },
    ]),
    ['module', { family: 'module' }],
    [
      'module bool 1.8',
      { family: 'module', moduleBoolean: true, moduleSizeFar: 1.4, moduleSizeNear: 1.8 },
    ],
    [
      'module adapt',
      {
        family: 'module',
        moduleAdaptive: true,
        moduleProportional: true,
        moduleWMm: 30,
        moduleSizeFar: 0.2,
      },
    ],
    ['module rot', { family: 'module', moduleRotationDeg: 37 }],
    ['scales clip', { family: 'scales', edgeClip: true }],
    ['hinge cross clip', { family: 'hinge', hingePattern: 'cross', edgeClip: true }],
    ['layers', { family: 'layers' }],
    [
      'hinge cross abierta',
      { family: 'hinge', hingePattern: 'cross', hingeSpacingMm: 10 },
    ],
    [
      'hinge bowling ancho',
      { family: 'hinge', hingePattern: 'bowling', hingeSpacingMm: 10 },
    ],
    ['image-like perf 24', { family: 'perforation', perfSides: 24 }],
    // separacion negativa (los modulos se solapan a proposito): igual sin cruces.
    ['module gap -4', { family: 'module', moduleGapMm: -4 }],
    ['module gap -4 bool', { family: 'module', moduleGapMm: -4, moduleBoolean: true }],
    [
      'module gaps X/Y',
      { family: 'module', moduleSeparateGaps: true, moduleGapMm: 2, moduleGapYMm: 9 },
    ],
    [
      'module adapt gap -3',
      {
        family: 'module',
        moduleAdaptive: true,
        moduleProportional: true,
        moduleGapMm: -3,
      },
    ],
    ['grid offset', { family: 'perforation', gridOffsetXMm: 7, gridOffsetYMm: -5 }],
  ]
  // grilla ajustada a un contorno no rectangular (trapecio, como una falda).
  const trapezoid = {
    outer: [
      [-150, -120],
      [150, -120],
      [90, 130],
      [-90, 130],
    ] as Vec2[],
    holes: [],
  }
  const fitted: [string, object][] = [
    ['fit contour perforation', { family: 'perforation', gridFitContour: true }],
    ['fit contour module', { family: 'module', gridFitContour: true }],
    [
      'fit contour hinge',
      { family: 'hinge', hingePattern: 'straight', gridFitContour: true },
    ],
  ]
  for (const [name, patch, boundary] of [
    ...cases.map(([n, p]) => [n, p, null] as const),
    ...fitted.map(([n, p]) => [n, p, trapezoid] as const),
  ]) {
    it(
      name,
      () => {
        const r = buildLaserCut(att, { ...base, ...patch } as typeof DEFAULT_LASER, {
          boundary,
        })
        expect(audit(r.paths)).toEqual({
          dup: 0,
          tiny: 0,
          shortSeg: 0,
          selfX: 0,
          selfOverlap: 0,
          crossX: 0,
          overlap: 0,
          touchMid: 0,
        })
        // CLO3D: ranuras de 0,2 mm (un corte de 1 mm da 0,2 mm2 de area).
        const c = audit(closeOpenCuts(r, 0.2).paths, 0.15)
        expect(c).toEqual({
          dup: 0,
          tiny: 0,
          shortSeg: 0,
          selfX: 0,
          selfOverlap: 0,
          crossX: 0,
          overlap: 0,
          touchMid: 0,
        })
      },
      60000,
    )
  }
})
