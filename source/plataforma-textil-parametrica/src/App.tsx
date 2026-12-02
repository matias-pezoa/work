/**
 * Layout raiz: barra lateral de parametros + viewport (3D, o vista 2D en
 * el modo Corte laser).
 * La geometria se deriva del estado con funciones puras y se memoiza aca (una
 * sola vez), compartida entre el panel (stats, export) y la escena.
 */
import { useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import './App.css'
import { Viewport } from './scene/Viewport'
import { SpikeFieldScene } from './components/SpikeFieldScene'
import { SpikeFieldPanel } from './components/SpikeFieldPanel'
import { WaveFieldScene } from './components/WaveFieldScene'
import { WaveFieldPanel } from './components/WaveFieldPanel'
import { useAppStore } from './state/store'
import { LaserView } from './components/LaserView'
import { LaserPanel } from './components/LaserPanel'
import { ProjectControls } from './components/ProjectControls'
import { buildSpikeField } from './geometry/spikeField'
import type { SpikePlacement } from './geometry/spikeField'
import type { WaveFieldResult } from './geometry/waveField'
import {
  computeWaveFieldSync,
  createWaveFieldClient,
  type WaveFieldJob,
} from './workers/waveFieldClient'
import type { LaserCutResult } from './geometry/laserCut'
import {
  computeLaserCutSync,
  createLaserCutClient,
  type LaserCutJob,
} from './workers/laserCutClient'
import { layoutOnBed, type BedLayout } from './geometry/laserBed'
import { specimenParams } from './geometry/laserSpecimens'
import { imageRect } from './geometry/laserImage'
import { polygonBounds } from './geometry/polygon'
import { threeToMm } from './utils/units'
import {
  attractorSetFrom,
  deleteSelection,
  useAttractorSet,
  type AttractorSetKind,
} from './state/attractorSets'

export default function App() {
  const mode = useAppStore((s) => s.mode)
  const setMode = useAppStore((s) => s.setMode)
  const reset = useAppStore((s) => s.reset)
  const planeSize = useAppStore((s) => s.field.planeSize)
  const wavePlaneSize = useAppStore((s) => s.wave.planeSize)

  const spikes = useSpikeField()
  const waves = useWaveFieldResult(mode === 'wave')
  const [laser, laserPending] = useLaserCut(mode === 'laser', spikes.placements)
  const laserFamily = useAppStore((s) => s.laser.family)
  const laserSet = useAttractorSet('laser')
  const bed = useLaserBed(laser)
  const previewBed = useAppStore((s) => s.laserPreviewBed) && bed !== null
  const underlay = useImageUnderlay(laser)
  useDeleteShortcut(mode === 'laser' && laserFamily === 'footprint' ? null : mode)

  return (
    <div className="app">
      <div className="grain" aria-hidden="true" />

      <header className="frame-bar">
        <div className="frame-bar-left">
          <span>MP — 2026</span>
          <nav className="frame-nav">
            <a href="../index.html" className="frame-nav-btn">
              Inicio
            </a>
          </nav>
        </div>
        <span>Plataforma paramétrica textil</span>
      </header>

      <main className="viewport">
        {mode === 'laser' && laser && previewBed && bed ? (
          // key propia: el zoom/encuadre de la cama no se arrastra a la vista de diseno.
          <LaserView
            key="bed"
            result={{
              ...laser,
              paths: bed.paths,
              bounds: bed.bounds,
              sheet: { outer: [], holes: [] },
              labels: bed.labels,
            }}
            frames={bed.frames}
            set={null}
          />
        ) : mode === 'laser' && laser ? (
          <LaserView
            key="design"
            result={laser}
            set={
              laserFamily === 'footprint' || laserFamily === 'image' || underlay?.field
                ? null
                : laserSet
            }
            image={underlay}
          />
        ) : (
          <Viewport>
            {mode === 'volume' && (
              <SpikeFieldScene geometry={spikes.geometry} planeSize={planeSize} />
            )}
            {mode === 'wave' && waves && (
              <WaveFieldScene geometry={waves.geometry} planeSize={wavePlaneSize} />
            )}
          </Viewport>
        )}
        <div className="obs-meta obs-meta-top">
          <span>{mode === 'laser' ? 'Escala 1:1 — grilla 10 mm' : '1 u = 1 cm'}</span>
          <span className="ref">Viewport — {MODE_LABEL[mode]}</span>
        </div>
        <p className="obs-meta note">
          <span>
            {mode === 'volume' &&
              'Puas solidas y autosoportadas que emergen del plano (base de tela), sin solape entre si. Altura, radios, inclinacion y densidad segun el mapa de atractores.'}
            {mode === 'wave' &&
              'Peine de costillas independientes (contour): cada una nace en y=0 sin plancha de base, que fluyen siguiendo la direccion de los atractores (R rota el punto seleccionado), con relieve concentrico o direccional.'}
            {mode === 'laser' &&
              'Solo vector: cortes y calados sobre la pieza plana, con puente minimo de material y kerf compensado. En el archivo: azul calado · verde corte · rojo contorno.'}
          </span>
        </p>
      </main>

      <aside className="sidebar">
        <header className="brand">
          <p className="eyebrow">Fabricación digital · moda</p>
          <h1>Plataforma parametrica textil</h1>
          <div className="seg mode">
            <button
              type="button"
              className={mode === 'volume' ? 'active' : ''}
              onClick={() => setMode('volume')}
            >
              Volumen (3D)
            </button>
            <button
              type="button"
              className={mode === 'wave' ? 'active' : ''}
              onClick={() => setMode('wave')}
            >
              Ondas (3D)
            </button>
            <button
              type="button"
              className={mode === 'laser' ? 'active' : ''}
              onClick={() => setMode('laser')}
            >
              Corte laser
            </button>
          </div>
          <button type="button" className="ghost" onClick={reset}>
            Restablecer todo
          </button>
          <ProjectControls />
        </header>

        {mode === 'volume' && <SpikeFieldPanel result={spikes} />}
        {mode === 'wave' && waves && <WaveFieldPanel result={waves} />}
        {mode === 'laser' && laser && (
          <LaserPanel
            result={laser}
            pending={laserPending}
            bed={bed}
            spikeCount={spikes.placements.length}
          />
        )}
      </aside>
    </div>
  )
}

const MODE_LABEL = { volume: 'Volumen', wave: 'Ondas', laser: 'Corte laser' } as const

/**
 * Supr / Delete (o Backspace, la tecla "delete" de Mac) borra el punto o el
 * atractor seleccionado del modo activo. Se ignora mientras se escribe en un
 * campo de texto/numero, para no borrar atractores al editar un valor.
 * En el modo Ondas, R alterna el gizmo entre mover y rotar.
 */
function useDeleteShortcut(kind: AttractorSetKind | null) {
  useEffect(() => {
    if (!kind) return
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null
      const typing =
        t?.isContentEditable ||
        t?.tagName === 'TEXTAREA' ||
        (t?.tagName === 'INPUT' &&
          !['range', 'checkbox', 'button'].includes((t as HTMLInputElement).type))
      if (typing) return
      const state = useAppStore.getState()
      if (
        kind === 'wave' &&
        (e.key === 'r' || e.key === 'R') &&
        !e.ctrlKey &&
        !e.metaKey &&
        !e.altKey
      ) {
        state.setGizmoMode(state.gizmoMode === 'rotate' ? 'translate' : 'rotate')
        return
      }
      if (e.key !== 'Delete' && e.key !== 'Backspace') return
      // snapshot fresco del store: el listener no se recrea en cada cambio.
      if (deleteSelection(attractorSetFrom(useAppStore.getState(), kind)))
        e.preventDefault()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [kind])
}

/**
 * Corte laser (2D, mm). Solo se calcula con el modo activo: no hay malla que
 * liberar, pero recorrer la grilla en cada cambio de los modos 3D seria
 * trabajo perdido. Se calcula en un Web Worker (laserCutClient.ts) para que
 * una pieza grande no congele la interfaz: mientras tanto se muestra el
 * ultimo resultado listo. Solo el primero se calcula aca, para no arrancar
 * con la vista vacia.
 */
function useLaserCut(active: boolean, placements: readonly SpikePlacement[]) {
  const laser = useAppStore((s) => s.laser)
  const attractors = useAppStore((s) => s.laserAttractors)
  const baseShape = useAppStore((s) => s.baseShape)
  const spikePlaneSize = useAppStore((s) => s.field.planeSize)
  const image = useAppStore((s) => s.laserImage)
  const specimen = useAppStore((s) => s.laserPiece === 'specimen')

  const job = useMemo((): LaserCutJob | null => {
    if (!active) return null
    const footprints =
      laser.family === 'footprint'
        ? placements.map((p) => ({
            x: threeToMm(p.x),
            z: threeToMm(p.z),
            rootRadiusMm: p.rootRadiusMm,
          }))
        : []
    // probeta: pieza fija de 200 x 200 (la forma importada no aplica). Al
    // worker va solo lo que usa el calculo (sin las demas piezas ni la vista
    // previa de la imagen).
    return {
      attractors,
      params: specimen ? specimenParams(laser) : laser,
      input: {
        boundary:
          specimen || !baseShape
            ? null
            : { outer: baseShape.outer, holes: baseShape.holes },
        footprints,
        footprintPlaneMm: threeToMm(spikePlaneSize),
        image: image && { width: image.width, height: image.height, lum: image.lum },
      },
    }
  }, [active, laser, attractors, baseShape, placements, spikePlaneSize, image, specimen])

  const [client] = useState(createLaserCutClient)
  useEffect(() => () => client.dispose(), [client])
  const [latest, setLatest] = useState<{
    job: LaserCutJob
    result: LaserCutResult
  } | null>(null)
  const hasResult = latest !== null
  const first = useMemo(
    () => (job && !hasResult ? computeLaserCutSync(job) : null),
    [job, hasResult],
  )
  useEffect(() => {
    if (job) client.run(job, (result) => setLatest({ job, result }))
  }, [job, client])

  if (!job) return [null, false] as const
  if (!latest) return [first, false] as const
  // pending: lo que se ve todavia no refleja el ultimo cambio (no exportar aun).
  return [latest.result, latest.job !== job] as const
}

/** Imagen bajo los calados (familia imagen o imagen como campo), en mm de la pieza. */
function useImageUnderlay(design: LaserCutResult | null) {
  const laser = useAppStore((s) => s.laser)
  const image = useAppStore((s) => s.laserImage)
  if (!design || !image) return null
  const field =
    laser.imgAsField && laser.family !== 'image' && laser.family !== 'footprint'
  if (laser.family !== 'image' && !field) return null
  return {
    url: image.previewUrl,
    rect: imageRect(image, polygonBounds(design.sheet.outer), laser),
    invert: laser.imgInvert,
    field,
  }
}

/** Familia capas: cada capa como pieza suelta, distribuida en la cama del laser. */
function useLaserBed(result: LaserCutResult | null): BedLayout | null {
  const laser = useAppStore((s) => s.laser)
  return useMemo(() => {
    if (!result || laser.family !== 'layers' || result.pieces.length === 0) return null
    return layoutOnBed(result.pieces, {
      widthMm: laser.bedWidthMm,
      heightMm: laser.bedHeightMm,
      gapMm: laser.bedGapMm,
      labelMm: laser.bedLabelMm,
    })
  }, [
    result,
    laser.family,
    laser.bedWidthMm,
    laser.bedHeightMm,
    laser.bedGapMm,
    laser.bedLabelMm,
  ])
}

function useSpikeField() {
  const field = useAppStore((s) => s.field)
  const attractors = useAppStore((s) => s.attractors)
  const baseShape = useAppStore((s) => s.baseShape)

  const result = useMemo(
    () => buildSpikeField(attractors, field, baseShape),
    [attractors, field, baseShape],
  )
  useDisposePrevious(result.geometry)
  return result
}

/**
 * Ondas solo se calcula con su modo activo: con una base grande (una falda de
 * 1,2 m) armar la malla tarda segundos, y antes se rehacia en cada cambio de
 * la base aunque se estuviera en Corte laser. Como el laser, va en un Web
 * Worker (waveFieldClient.ts) y mientras tanto se ve la ultima malla lista;
 * solo la primera se calcula aca.
 */
function useWaveFieldResult(active: boolean) {
  const wave = useAppStore((s) => s.wave)
  const attractors = useAppStore((s) => s.waveAttractors)
  const baseShape = useAppStore((s) => s.baseShape)

  const job = useMemo(
    (): WaveFieldJob | null =>
      active
        ? {
            attractors,
            params: wave,
            boundary: baseShape && { outer: baseShape.outer, holes: baseShape.holes },
          }
        : null,
    [active, attractors, wave, baseShape],
  )
  const [client] = useState(createWaveFieldClient)
  useEffect(() => () => client.dispose(), [client])
  const [latest, setLatest] = useState<WaveFieldResult | null>(null)
  const hasResult = latest !== null
  const first = useMemo(
    () => (job && !hasResult ? computeWaveFieldSync(job) : null),
    [job, hasResult],
  )
  useEffect(() => {
    if (job) client.run(job, setLatest)
  }, [job, client])

  const result = job ? (latest ?? first) : null
  useDisposePrevious(result?.geometry ?? null)
  return result
}

/** Libera la BufferGeometry anterior cuando el memo produce una nueva. */
function useDisposePrevious(geometry: THREE.BufferGeometry | null) {
  const prev = useRef<THREE.BufferGeometry | null>(null)
  useEffect(() => {
    if (prev.current && prev.current !== geometry) prev.current.dispose()
    prev.current = geometry
  }, [geometry])
  useEffect(() => () => prev.current?.dispose(), [])
}
