/**
 * Probeta recortada de una pieza grande: un recuadro (centro + ancho x alto,
 * en mm, en el plano de la pieza) que el usuario ubica sobre el diseno para
 * probar una parte del calado en el laser antes de cortar la pieza entera.
 *
 * Los cortes del recuadro se recortan con la misma regla exacta del margen
 * (`createMarginClip`): nada queda a menos de `marginMm` del borde de la
 * probeta. Los trazos ya vienen compensados por kerf del diseno; el contorno
 * de la probeta es el recuadro, kerf/2 hacia afuera como cualquier pieza.
 * Funcion pura.
 */
import type { CutPath, LaserCutResult } from './laserCut'
import { MIN_FEATURE_MM } from './laserCut'
import { createMarginClip } from './marginClip'
import { offsetPolygon, polygonBounds, type Boundary, type Vec2 } from './polygon'

export interface CropRect {
  cx: number
  cz: number
  w: number
  h: number
}

export function cropOutline(r: CropRect): Vec2[] {
  const hw = r.w / 2
  const hh = r.h / 2
  return [
    [r.cx - hw, r.cz - hh],
    [r.cx + hw, r.cz - hh],
    [r.cx + hw, r.cz + hh],
    [r.cx - hw, r.cz + hh],
  ]
}

/**
 * @param compMm kerf compensado en el archivo (0 si la compensacion esta apagada).
 */
export function cropToSpecimen(
  result: Pick<LaserCutResult, 'paths'>,
  rect: CropRect,
  marginMm: number,
  compMm: number,
): Pick<LaserCutResult, 'paths' | 'bounds'> {
  const outline = cropOutline(rect)
  const boundary: Boundary = { outer: outline, holes: [] }
  const clip = createMarginClip(boundary, Math.max(0, marginMm))
  const interior = result.paths.filter((p) => p.layer !== 'contorno')
  // el recuadro es un rectangulo: por caja se resuelve casi todo (entero
  // adentro del margen = se queda; entero afuera = se va) y solo lo que cruza
  // el borde pasa por el recorte exacto.
  const m = Math.max(0, marginMm)
  const inX0 = rect.cx - rect.w / 2 + m
  const inX1 = rect.cx + rect.w / 2 - m
  const inZ0 = rect.cz - rect.h / 2 + m
  const inZ1 = rect.cz + rect.h / 2 - m
  const kept: CutPath[] = []
  for (const p of interior) {
    const b = polygonBounds(p.points)
    if (b.minX >= inX0 && b.maxX <= inX1 && b.minZ >= inZ0 && b.maxZ <= inZ1) {
      kept.push(p)
      continue
    }
    if (b.maxX < inX0 || b.minX > inX1 || b.maxZ < inZ0 || b.minZ > inZ1) continue
    for (const s of clip.clip(
      [{ points: [...p.points], closed: p.closed }],
      MIN_FEATURE_MM,
    ))
      kept.push({ layer: p.layer, points: s.points, closed: s.closed })
  }
  const contour = offsetPolygon(outline, compMm / 2)
  return {
    // contorno al final: la probeta no se suelta antes de terminar los calados.
    paths: [...kept, { layer: 'contorno', points: contour, closed: true }],
    bounds: polygonBounds(contour),
  }
}
