/**
 * Vista 2D del modo Corte laser: la pieza a escala real (mm) con grilla de
 * 10 mm, los trazos de corte por capa y los atractores editables.
 *
 * Interaccion: arrastrar un atractor (o un punto de control de una curva) lo
 * mueve; arrastrar el fondo desplaza la vista; la rueda hace zoom alrededor
 * del cursor; doble clic en el fondo vuelve a encuadrar la pieza. A
 * diferencia del viewport 3D, aca los atractores son elementos SVG propios,
 * asi que no existe el problema del gizmo que "atraviesa" el clic (ver
 * CLAUDE.md, seccion Interaccion).
 *
 * Clic derecho: agrega un punto a la curva seleccionada (o un atractor punto
 * si no hay curva seleccionada), ver `addAtPoint`. Las curvas se dibujan con
 * `curvePath`, la misma polilinea que usa el campo. Manejador circular =
 * vertice suave, cuadrado = esquina.
 */
import { useEffect, useMemo, useRef, useState } from 'react'
import type { PointerEvent as ReactPointerEvent } from 'react'
import * as THREE from 'three'
import { curvePath } from '../geometry/attractionField'
import { addAtPoint, type AttractorSet } from '../state/attractorSets'
import { ELEMENT_FAMILIES, LAYER_ORDER } from '../geometry/laserCut'
import { symmetryAxes } from '../geometry/laserPattern'
import { useAppStore } from '../state/store'
import type { LaserCutResult } from '../geometry/laserCut'
import { polygonBounds, type Vec2 } from '../geometry/polygon'
import { pathData } from '../io/exportLaser'
import type { ImageRect } from '../geometry/laserImage'
import { mmToThree, threeToMm } from '../utils/units'

interface LaserViewProps {
  result: LaserCutResult
  /** null = la familia no usa atractores (huella de puas) o se ve la cama. */
  set: AttractorSet | null
  /** Marcos de la cama del laser (vista previa de piezas). */
  frames?: readonly (readonly Vec2[])[]
  /** Imagen de referencia bajo los calados (familia imagen / campo de imagen). */
  image?: { url: string; rect: ImageRect; invert: boolean } | null
}

/** Aire alrededor de la pieza al encuadrar, en mm. */
const FIT_PAD_MM = 20
/** Radio de los manejadores de atractor, en px de pantalla. */
const HANDLE_PX = 7

type Drag =
  | { kind: 'attractor'; id: string; index: number }
  | { kind: 'center' }
  /** recuadro de la probeta recortada: `grab` = donde se tomo, respecto de su centro. */
  | { kind: 'crop'; grab: Vec2 }
  | { kind: 'pan'; clientX: number; clientY: number; center: Vec2 }

export function LaserView({ result, set, frames = [], image = null }: LaserViewProps) {
  const attractors = set?.attractors ?? null
  const selectedId = set?.selectedId ?? null
  const selectedPointIndex = set?.selectedPointIndex ?? null
  const svgRef = useRef<SVGSVGElement>(null)
  const drag = useRef<Drag | null>(null)
  const [size, setSize] = useState({ w: 800, h: 600 })
  const [zoom, setZoom] = useState(1)
  const [center, setCenter] = useState<Vec2 | null>(null)

  const laser = useAppStore((s) => s.laser)
  const guides = useAppStore((s) => s.laserGuides)
  const snapGuides = useAppStore((s) => s.laserSnapGuides)
  const guideBounds = polygonBounds(result.sheet.outer)
  const guideX = [0.25, 0.5, 0.75].map(
    (t) => guideBounds.minX + t * (guideBounds.maxX - guideBounds.minX),
  )
  const guideY = [0.25, 0.5, 0.75].map(
    (t) => guideBounds.minZ + t * (guideBounds.maxZ - guideBounds.minZ),
  )
  const setLaserParam = useAppStore((s) => s.setLaserParam)
  const crop = useAppStore((s) => s.laserCrop)
  const setCrop = useAppStore((s) => s.setLaserCrop)
  const laserPiece = useAppStore((s) => s.laserPiece)
  // recuadro de probeta: solo en el diseno de una pieza propia (no en la
  // probeta fija, ni en la cama de capas).
  const showCrop =
    crop.enabled &&
    laserPiece === 'custom' &&
    laser.family !== 'layers' &&
    frames.length === 0
  const showCenter =
    set !== null &&
    ((ELEMENT_FAMILIES.has(laser.family) && laser.layout === 'radial') ||
      (laser.family === 'layers' && laser.layerJoin === 'center') ||
      laser.symmetry !== 'none')
  const axes = symmetryAxes(laser.symmetry, laser.symmetryOrder)
  // copias por simetria: se dibujan punteadas y no se editan.
  const ghosts = set ? result.fieldAttractors.filter((a) => a.id.includes('~')) : []

  const { minX, maxX, minZ, maxZ } = result.bounds
  const fitCenter: Vec2 = [(minX + maxX) / 2, (minZ + maxZ) / 2]
  const c = center ?? fitCenter

  // encuadre: la pieza + aire entra completa respetando la proporcion del contenedor.
  const fitW = Math.max(
    maxX - minX + 2 * FIT_PAD_MM,
    ((maxZ - minZ + 2 * FIT_PAD_MM) * size.w) / size.h,
  )
  const vbW = fitW / zoom
  const vbH = (vbW * size.h) / size.w
  const mmPerPx = vbW / size.w
  const snapPoint = (p: Vec2): Vec2 => {
    if (!guides || !snapGuides) return p
    const near = (value: number, lines: number[]) => {
      const closest = lines.reduce((a, b) =>
        Math.abs(b - value) < Math.abs(a - value) ? b : a,
      )
      return Math.abs(closest - value) <= 8 * mmPerPx ? closest : value
    }
    return [near(p[0], guideX), near(p[1], guideY)]
  }

  useEffect(() => {
    const svg = svgRef.current
    if (!svg) return
    const ro = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect
      if (width > 0 && height > 0) setSize({ w: width, h: height })
    })
    ro.observe(svg)
    return () => ro.disconnect()
  }, [])

  // rueda: listener nativo no pasivo, para poder evitar el scroll de la pagina.
  const view = useRef({ c, zoom, vbW, vbH })
  useEffect(() => {
    view.current = { c, zoom, vbW, vbH }
  })
  useEffect(() => {
    const svg = svgRef.current
    if (!svg) return
    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      const v = view.current
      const rect = svg.getBoundingClientRect()
      const px = v.c[0] + ((e.clientX - rect.left) / rect.width - 0.5) * v.vbW
      const pz = v.c[1] + ((e.clientY - rect.top) / rect.height - 0.5) * v.vbH
      const next = Math.min(40, Math.max(0.25, v.zoom * Math.exp(-e.deltaY * 0.0015)))
      const k = v.zoom / next
      // el punto bajo el cursor queda fijo
      setCenter([px + (v.c[0] - px) * k, pz + (v.c[1] - pz) * k])
      setZoom(next)
    }
    svg.addEventListener('wheel', onWheel, { passive: false })
    return () => svg.removeEventListener('wheel', onWheel)
  }, [])

  const toMm = (clientX: number, clientY: number): Vec2 => {
    const rect = svgRef.current!.getBoundingClientRect()
    return [
      c[0] + ((clientX - rect.left) / rect.width - 0.5) * vbW,
      c[1] + ((clientY - rect.top) / rect.height - 0.5) * vbH,
    ]
  }

  const onPointerMove = (e: ReactPointerEvent<SVGSVGElement>) => {
    const d = drag.current
    if (!d) return
    if (d.kind === 'pan') {
      setCenter([
        d.center[0] - (e.clientX - d.clientX) * mmPerPx,
        d.center[1] - (e.clientY - d.clientY) * mmPerPx,
      ])
      return
    }
    if (d.kind === 'crop') {
      const [x, z] = toMm(e.clientX, e.clientY)
      // el centro del recuadro queda dentro de la caja de la pieza.
      const sb = polygonBounds(result.sheet.outer)
      setCrop({
        cx: Math.round(Math.min(sb.maxX, Math.max(sb.minX, x - d.grab[0]))),
        cz: Math.round(Math.min(sb.maxZ, Math.max(sb.minZ, z - d.grab[1]))),
      })
      return
    }
    if (d.kind === 'center') {
      const [x, z] = toMm(e.clientX, e.clientY)
      // el centro se guarda como desplazamiento desde el centro de la caja de
      // la pieza. Se mide contra la PIEZA, no contra `result.center`: el
      // resultado llega del worker con retraso y sumar sobre el valor viejo
      // hacia que el centro se disparara lejos del cursor y se perdiera.
      // Ademas no sale de la caja de la pieza.
      const sb = polygonBounds(result.sheet.outer)
      const cx = (sb.minX + sb.maxX) / 2
      const cz = (sb.minZ + sb.maxZ) / 2
      const clampTo = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))
      setLaserParam('centerXMm', Math.round(clampTo(x, sb.minX, sb.maxX) - cx))
      setLaserParam('centerZMm', Math.round(clampTo(z, sb.minZ, sb.maxZ) - cz))
      return
    }
    const a = attractors?.find((at) => at.id === d.id)
    if (!a) return
    const [x, z] = snapPoint(toMm(e.clientX, e.clientY))
    const p = new THREE.Vector3(mmToThree(x), 0, mmToThree(z))
    if (a.kind === 'point') set?.update(a.id, { position: p })
    else set?.update(a.id, { points: a.points.map((q, i) => (i === d.index ? p : q)) })
  }

  const endDrag = (e: ReactPointerEvent<SVGSVGElement>) => {
    drag.current = null
    if (svgRef.current?.hasPointerCapture(e.pointerId)) {
      svgRef.current.releasePointerCapture(e.pointerId)
    }
  }

  const startAttractorDrag = (e: ReactPointerEvent, id: string, index: number) => {
    e.stopPropagation()
    if (e.button !== 0) return
    set?.select(id, index)
    drag.current = { kind: 'attractor', id, index }
    svgRef.current?.setPointerCapture(e.pointerId)
  }

  const layerPaths = useMemo(
    () =>
      LAYER_ORDER.map((layer) => ({
        layer,
        d: result.paths
          .filter((p) => p.layer === layer)
          .map(pathData)
          .join(''),
      })),
    [result.paths],
  )

  const sheetD = useMemo(() => {
    const ring = (pts: readonly Vec2[]) =>
      pts.length ? pathData({ layer: 'contorno', points: [...pts], closed: true }) : ''
    return ring(result.sheet.outer) + result.sheet.holes.map(ring).join('')
  }, [result.sheet])

  const handleR = HANDLE_PX * mmPerPx

  return (
    <svg
      ref={svgRef}
      className="laser-view"
      viewBox={`${c[0] - vbW / 2} ${c[1] - vbH / 2} ${vbW} ${vbH}`}
      onPointerDown={(e) => {
        if (e.button !== 0) return
        set?.select(null)
        drag.current = { kind: 'pan', clientX: e.clientX, clientY: e.clientY, center: c }
        svgRef.current?.setPointerCapture(e.pointerId)
      }}
      onPointerMove={onPointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onContextMenu={(e) => {
        e.preventDefault()
        if (!set) return
        const [x, z] = snapPoint(toMm(e.clientX, e.clientY))
        addAtPoint(set, new THREE.Vector3(mmToThree(x), 0, mmToThree(z)), 0)
      }}
      onDoubleClick={() => {
        setZoom(1)
        setCenter(null)
      }}
    >
      <defs>
        <pattern id="laser-grid" width={10} height={10} patternUnits="userSpaceOnUse">
          <path d="M10 0H0V10" className="laser-grid-line" />
        </pattern>
        <clipPath id="laser-sheet-clip">
          <path d={sheetD} fillRule="evenodd" />
        </clipPath>
      </defs>

      <path d={sheetD} className="laser-sheet" fillRule="evenodd" />
      {image && (
        <image
          href={image.url}
          x={image.rect.x}
          y={image.rect.z}
          width={image.rect.w}
          height={image.rect.h}
          preserveAspectRatio="none"
          clipPath="url(#laser-sheet-clip)"
          className="laser-image"
          style={image.invert ? { filter: 'invert(1)' } : undefined}
        />
      )}
      <path d={sheetD} fill="url(#laser-grid)" fillRule="evenodd" />

      {frames.map((f, k) => (
        <path
          key={k}
          d={pathData({ layer: 'contorno', points: [...f], closed: true })}
          className="laser-bed-frame"
        />
      ))}

      {layerPaths.map(({ layer, d }) =>
        d ? <path key={layer} d={d} className={`laser-cut laser-cut-${layer}`} /> : null,
      )}

      {result.labels.map((l, k) => (
        <text
          key={k}
          x={l.x}
          y={l.z}
          fontSize={l.sizeMm}
          textAnchor={l.anchor ?? 'middle'}
          dominantBaseline={l.anchor ? 'auto' : 'central'}
          className="laser-label"
        >
          {l.text}
        </text>
      ))}

      {guides && set && frames.length === 0 && (
        <g
          pointerEvents="none"
          fill="none"
          stroke="#55d9ef"
          vectorEffect="non-scaling-stroke"
        >
          {guideX.map((x, i) => (
            <line
              key={`x${i}`}
              x1={x}
              x2={x}
              y1={guideBounds.minZ}
              y2={guideBounds.maxZ}
              strokeWidth={i === 1 ? 1.3 : 0.7}
              strokeDasharray={i === 1 ? '8 4' : '3 5'}
              vectorEffect="non-scaling-stroke"
            />
          ))}
          {guideY.map((y, i) => (
            <line
              key={`y${i}`}
              y1={y}
              y2={y}
              x1={guideBounds.minX}
              x2={guideBounds.maxX}
              strokeWidth={i === 1 ? 1.3 : 0.7}
              strokeDasharray={i === 1 ? '8 4' : '3 5'}
              vectorEffect="non-scaling-stroke"
            />
          ))}
          <circle
            cx={guideX[1]}
            cy={guideY[1]}
            r={5 * mmPerPx}
            strokeWidth={1.5}
            vectorEffect="non-scaling-stroke"
          />
          <text
            x={guideX[1] + 9 * mmPerPx}
            y={guideY[1] - 9 * mmPerPx}
            fill="#55d9ef"
            stroke="none"
            fontSize={11 * mmPerPx}
          >
            Centro
          </text>
        </g>
      )}

      {ghosts.map((a) =>
        a.kind === 'point' ? (
          <circle
            key={a.id}
            cx={threeToMm(a.position.x)}
            cy={threeToMm(a.position.z)}
            r={threeToMm(a.radius)}
            className="laser-attr-ghost"
          />
        ) : (
          <polyline
            key={a.id}
            points={curvePath(a)
              .map((p) => `${threeToMm(p.x)},${threeToMm(p.z)}`)
              .join(' ')}
            className="laser-attr-ghost"
          />
        ),
      )}

      {showCrop && (
        <g className="laser-crop">
          {/* zona donde quedan los cortes (margen interior) */}
          <rect
            x={crop.cx - crop.w / 2 + crop.marginMm}
            y={crop.cz - crop.h / 2 + crop.marginMm}
            width={Math.max(0, crop.w - 2 * crop.marginMm)}
            height={Math.max(0, crop.h - 2 * crop.marginMm)}
            className="laser-crop-margin"
          />
          <rect
            x={crop.cx - crop.w / 2}
            y={crop.cz - crop.h / 2}
            width={crop.w}
            height={crop.h}
            className="laser-crop-rect"
            onPointerDown={(e) => {
              e.stopPropagation()
              if (e.button !== 0) return
              const [x, z] = toMm(e.clientX, e.clientY)
              drag.current = { kind: 'crop', grab: [x - crop.cx, z - crop.cz] }
              svgRef.current?.setPointerCapture(e.pointerId)
            }}
          />
          <text
            x={crop.cx - crop.w / 2}
            y={crop.cz - crop.h / 2 - 2 * mmPerPx * 6}
            fontSize={11 * mmPerPx}
            className="laser-crop-label"
          >
            probeta {crop.w} x {crop.h} mm
          </text>
        </g>
      )}

      {showCenter && (
        <g className="laser-center">
          {axes.map((ang, k) => {
            const L = 4 * (maxX - minX + maxZ - minZ)
            const [cx, cz] = result.center
            return (
              <line
                key={k}
                x1={cx - Math.cos(ang) * L}
                y1={cz - Math.sin(ang) * L}
                x2={cx + Math.cos(ang) * L}
                y2={cz + Math.sin(ang) * L}
                className="laser-axis"
              />
            )
          })}
          <path
            d={`M${result.center[0] - 2.2 * handleR} ${result.center[1]}h${4.4 * handleR}M${result.center[0]} ${result.center[1] - 2.2 * handleR}v${4.4 * handleR}`}
            className="laser-center-cross"
          />
          <circle
            cx={result.center[0]}
            cy={result.center[1]}
            r={1.4 * handleR}
            className="laser-center-handle"
            onPointerDown={(e) => {
              e.stopPropagation()
              if (e.button !== 0) return
              drag.current = { kind: 'center' }
              svgRef.current?.setPointerCapture(e.pointerId)
            }}
            onDoubleClick={(e) => {
              e.stopPropagation()
              setLaserParam('centerXMm', 0)
              setLaserParam('centerZMm', 0)
            }}
          />
        </g>
      )}

      {attractors?.map((a) => {
        const selected = a.id === selectedId
        const cls = `laser-attr${selected ? ' selected' : ''}${a.strength < 0 ? ' negative' : ''}`
        const pts = a.kind === 'point' ? [a.position] : a.points
        const radiusMm = threeToMm(a.radius)
        return (
          <g key={a.id} className={cls}>
            {a.kind === 'point' ? (
              <circle
                cx={threeToMm(a.position.x)}
                cy={threeToMm(a.position.z)}
                r={radiusMm}
                className="laser-attr-reach"
              />
            ) : (
              <polyline
                points={curvePath(a)
                  .map((p) => `${threeToMm(p.x)},${threeToMm(p.z)}`)
                  .join(' ')}
                className="laser-attr-line"
              />
            )}
            {pts.map((p, i) => {
              const cx = threeToMm(p.x)
              const cy = threeToMm(p.z)
              const active = selected && i === (selectedPointIndex ?? 0)
              const handleCls = `laser-attr-handle${active ? ' active' : ''}`
              const onDown = (e: ReactPointerEvent) => startAttractorDrag(e, a.id, i)
              return a.kind === 'curve' && !a.smooth[i] ? (
                <rect
                  key={i}
                  x={cx - handleR}
                  y={cy - handleR}
                  width={2 * handleR}
                  height={2 * handleR}
                  className={handleCls}
                  onPointerDown={onDown}
                />
              ) : (
                <circle
                  key={i}
                  cx={cx}
                  cy={cy}
                  r={handleR}
                  className={handleCls}
                  onPointerDown={onDown}
                />
              )
            })}
          </g>
        )
      })}
    </svg>
  )
}
