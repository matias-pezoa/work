import { describe, expect, it } from 'vitest'
import * as THREE from 'three'
import { buildLaserCut, DEFAULT_LASER } from '../laserCut'
import { createAttractor } from '../attractionField'
import { cropToSpecimen } from '../laserCrop'

describe('probeta recortada de una pieza', () => {
  // pieza de 600 x 400 con calados por todos lados.
  const piece = buildLaserCut(
    [createAttractor(new THREE.Vector3(0, 0, 0), { radius: 40, falloff: 'linear' })],
    {
      ...DEFAULT_LASER,
      family: 'perforation',
      sheetWidthMm: 600,
      sheetHeightMm: 400,
      distribution: 'full',
    },
  )
  const rect = { cx: 60, cz: -30, w: 200, h: 150 }
  const comp = DEFAULT_LASER.kerfMm
  const s = cropToSpecimen(piece, rect, 10, comp)

  it('mide el recuadro + kerf y el contorno va al final', () => {
    expect(s.bounds.maxX - s.bounds.minX).toBeCloseTo(200 + comp, 6)
    expect(s.bounds.maxZ - s.bounds.minZ).toBeCloseTo(150 + comp, 6)
    expect(s.paths[s.paths.length - 1].layer).toBe('contorno')
    expect(s.paths.filter((p) => p.layer === 'contorno')).toHaveLength(1)
  })

  it('ningun corte queda fuera del margen interior', () => {
    const interior = s.paths.filter((p) => p.layer !== 'contorno')
    expect(interior.length).toBeGreaterThan(10)
    for (const p of interior)
      for (const [x, z] of p.points) {
        expect(x).toBeGreaterThanOrEqual(60 - 100 + 10 - 1e-6)
        expect(x).toBeLessThanOrEqual(60 + 100 - 10 + 1e-6)
        expect(z).toBeGreaterThanOrEqual(-30 - 75 + 10 - 1e-6)
        expect(z).toBeLessThanOrEqual(-30 + 75 - 10 + 1e-6)
      }
  })

  it('los calados enteros dentro del recuadro quedan identicos', () => {
    const inside = piece.paths.filter(
      (p) =>
        p.layer === 'calado' &&
        p.points.every(([x, z]) => x > -30 && x < 150 && z > -95 && z < 35),
    )
    expect(inside.length).toBeGreaterThan(0)
    for (const p of inside) expect(s.paths).toContain(p)
  })
})
