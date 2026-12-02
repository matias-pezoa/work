/**
 * Estado global de la app (Zustand).
 *
 * Guarda SOLO parametros que generan geometria, nunca las mallas resultantes.
 * Cada modulo de geometria las deriva de aca con funciones puras.
 */
import { create } from 'zustand'
import * as THREE from 'three'
import { DEFAULT_SPIKE_FIELD, type SpikeFieldParams } from '../geometry/spikeField'
import {
  DEFAULT_WAVE_FIELD,
  type CurveRibs,
  type WaveFieldParams,
} from '../geometry/waveField'
import {
  DEFAULT_LASER,
  LASER_MATERIALS,
  type LaserFamily,
  type LaserNumericKey,
  type LaserParams,
} from '../geometry/laserCut'
import {
  fitBoundaryToWidth,
  polygonBounds,
  rescaleBoundary,
  type Vec2,
} from '../geometry/polygon'
import type { ImportedBoundary, ImportedShapes } from '../io/importBoundary'
import type { ImportedImage } from '../io/importImage'
import type { ProjectState } from '../io/project'
import { SPECIMEN_SIZE_MM } from '../geometry/laserSpecimens'
import {
  applyAttractorPatch,
  scaleAttractor,
  createAttractor,
  createCurveAttractor,
  type Attractor,
  type AttractorPatch,
  type CombineMode,
} from '../geometry/attractionField'

export type AppMode = 'volume' | 'wave' | 'laser'
export type GizmoMode = 'translate' | 'rotate'
/** Corte laser: probeta fija de 200 x 200 mm, o pieza de medida/forma libre. */
export type LaserPiece = 'specimen' | 'custom'

/**
 * Probeta recortada de una pieza grande (export): recuadro en mm sobre la
 * pieza (centro + medidas) y margen interior de los cortes. Ver laserCrop.ts.
 */
export interface LaserCropState {
  enabled: boolean
  cx: number
  cz: number
  w: number
  h: number
  marginMm: number
}

export const DEFAULT_CROP: LaserCropState = {
  enabled: false,
  cx: 0,
  cz: 0,
  w: 200,
  h: 200,
  marginMm: 10,
}

/** Campos numericos de SpikeFieldParams editables desde la UI. */
export type FieldNumericKey = Exclude<keyof SpikeFieldParams, 'combine' | 'alignToField'>
/** Campos numericos de WaveFieldParams editables desde la UI. */
export type WaveNumericKey = Exclude<keyof WaveFieldParams, 'combine' | 'curveRibs'>

/**
 * Base personalizada importada (p. ej. una pieza de patron), compartida entre
 * los modos 3D. `outer`/`holes` (la pieza activa) ya estan centrados en el
 * origen y en mm.
 */
export interface BaseShapeState {
  outer: Vec2[]
  holes: Vec2[][]
  widthMm: number
  heightMm: number
  fileName: string
  /** Todas las piezas del archivo, crudas (unidades del archivo, mayor area primero). */
  pieces: ImportedBoundary[]
  /** Pieza activa dentro de `pieces`. */
  pieceIndex: number
}

/** Ancho de una pieza cruda, en unidades del archivo. */
function rawPieceWidth(piece: ImportedBoundary): number {
  const b = polygonBounds(piece.outer)
  return Math.max(b.maxX - b.minX, 1e-6)
}

function fitPiece(
  pieces: ImportedBoundary[],
  pieceIndex: number,
  widthMm: number,
  fileName: string,
): BaseShapeState {
  const piece = pieces[pieceIndex]
  const fitted = fitBoundaryToWidth(piece.outer, piece.holes, widthMm)
  return {
    outer: fitted.outer,
    holes: fitted.holes,
    widthMm: fitted.widthMm,
    heightMm: fitted.heightMm,
    fileName,
    pieces,
    pieceIndex,
  }
}

export interface AppState {
  mode: AppMode

  // --- Base personalizada (importada), compartida entre Volumen y Ondas ---
  baseShape: BaseShapeState | null

  // --- Modo Volumen: campo de puas desde un plano ---
  field: SpikeFieldParams
  attractors: Attractor[]
  selectedAttractorId: string | null

  // --- Modo Ondas: panel corrugado desde un plano ---
  wave: WaveFieldParams
  waveAttractors: Attractor[]
  selectedWaveAttractorId: string | null

  // --- Modo Corte laser: cortes y calados 2D sobre la pieza plana ---
  laser: LaserParams
  /** Atractores propios del modo, siempre sobre el plano (y = 0). */
  laserAttractors: Attractor[]
  selectedLaserAttractorId: string | null
  /** Familia capas: la vista muestra las piezas en la cama en vez del diseno. */
  laserPreviewBed: boolean
  /** Imagen para la familia imagen / campo de imagen (luminancia reducida). */
  laserImage: ImportedImage | null
  laserPiece: LaserPiece
  laserCrop: LaserCropState
  laserGuides: boolean
  laserSnapGuides: boolean
  /** Apellido de quien corta: va en el nombre de archivo (`apellido_probeta_NN`). */
  specimenSurname: string
  specimenNumber: number

  /**
   * Punto de control seleccionado del atractor seleccionado del modo activo
   * (0 para un atractor punto). Lo comparten el gizmo/vista, el panel y la
   * tecla Supr. Se reinicia al cambiar de atractor o de modo.
   */
  selectedPointIndex: number | null

  /** Gizmo 3D del punto activo: mover o rotar (rotar solo aplica a puntos del modo Ondas). */
  gizmoMode: GizmoMode

  // acciones
  setMode: (m: AppMode) => void
  setGizmoMode: (m: GizmoMode) => void
  setFieldParam: (key: FieldNumericKey, value: number) => void
  setCombine: (mode: CombineMode) => void
  toggleAlignToField: () => void

  addAttractor: (position: [number, number, number]) => void
  addAttractorCurve: (points: readonly [number, number, number][]) => void
  updateAttractor: (id: string, patch: AttractorPatch) => void
  removeAttractor: (id: string) => void
  selectAttractor: (id: string | null, pointIndex?: number | null) => void

  setWaveParam: (key: WaveNumericKey, value: number) => void
  setWaveCombine: (mode: CombineMode) => void
  setWaveCurveRibs: (curveRibs: CurveRibs) => void
  addWaveAttractor: (position: [number, number, number]) => void
  addWaveAttractorCurve: (points: readonly [number, number, number][]) => void
  updateWaveAttractor: (id: string, patch: AttractorPatch) => void
  removeWaveAttractor: (id: string) => void
  selectWaveAttractor: (id: string | null, pointIndex?: number | null) => void

  setLaserParam: (key: LaserNumericKey, value: number) => void
  /** Opciones no numericas del modo laser (patron, disposicion, simetria...). */
  setLaserOption: <K extends keyof LaserParams>(key: K, value: LaserParams[K]) => void
  setLaserFamily: (family: LaserFamily) => void
  setLaserMaterial: (materialId: string) => void
  setLaserCombine: (mode: CombineMode) => void
  toggleLaserAlign: () => void
  setLaserPreviewBed: (on: boolean) => void
  setLaserImage: (image: ImportedImage | null) => void
  setLaserPiece: (piece: LaserPiece) => void
  setLaserCrop: (patch: Partial<LaserCropState>) => void
  setSpecimenSurname: (surname: string) => void
  setSpecimenNumber: (n: number) => void
  addLaserAttractor: (position: [number, number, number]) => void
  addLaserAttractorCurve: (points: readonly [number, number, number][]) => void
  updateLaserAttractor: (id: string, patch: AttractorPatch) => void
  removeLaserAttractor: (id: string) => void
  selectLaserAttractor: (id: string | null, pointIndex?: number | null) => void

  /**
   * Carga las piezas de un archivo y activa la primera (la de mayor area), a
   * su medida real si el archivo trae unidades; si no, a `fallbackWidthMm`.
   */
  setBaseShape: (
    imported: ImportedShapes,
    fallbackWidthMm: number,
    fileName: string,
  ) => void
  /** Cambia la pieza activa manteniendo la escala: las piezas conservan su proporcion entre si. */
  selectBasePiece: (index: number) => void
  setBaseShapeWidthMm: (widthMm: number) => void
  clearBaseShape: () => void

  /** Abre un proyecto (.mpp o incrustado en un vector): reemplaza todo lo editable. */
  loadProject: (p: ProjectState) => void

  reset: () => void
}

function toVec3s(points: readonly [number, number, number][]): THREE.Vector3[] {
  return points.map(([x, y, z]) => new THREE.Vector3(x, y, z))
}

function initialAttractors(): Attractor[] {
  return [
    createAttractor(new THREE.Vector3(0, 5, 2), {
      radius: 12,
      strength: 1,
      falloff: 'gaussian',
    }),
    createAttractor(new THREE.Vector3(-9, 3, -7), {
      radius: 8,
      strength: 0.65,
      falloff: 'linear',
    }),
    createCurveAttractor(
      toVec3s([
        [6, 3, -8],
        [9, 3, 0],
        [6, 3, 8],
      ]),
      { radius: 5, strength: 0.8, falloff: 'linear', smooth: [true] },
    ),
  ]
}

function initialWaveAttractors(): Attractor[] {
  return [
    createAttractor(new THREE.Vector3(-3, 3, -2), {
      radius: 9,
      strength: 1,
      falloff: 'linear',
    }),
    createAttractor(new THREE.Vector3(5, 3, 4), {
      radius: 7,
      strength: 0.8,
      falloff: 'linear',
    }),
    createCurveAttractor(
      toVec3s([
        [-8, 3, 6],
        [0, 3, 9],
        [8, 3, 6],
      ]),
      { radius: 4, strength: 0.9, falloff: 'linear', smooth: [true] },
    ),
  ]
}

/** Atractores del modo Corte laser, en u3d (1u = 1cm) sobre y = 0: pieza de 300x200mm. */
/** Atractores de ejemplo, dentro de la probeta de 20 x 20 cm (1 u = 1 cm). */
function initialLaserAttractors(): Attractor[] {
  return [
    createAttractor(new THREE.Vector3(-4, 0, -3), {
      radius: 7,
      strength: 1,
      falloff: 'gaussian',
    }),
    createAttractor(new THREE.Vector3(5, 0, 3), {
      radius: 5,
      strength: 0.8,
      falloff: 'linear',
    }),
    createCurveAttractor(
      toVec3s([
        [-8, 0, 7],
        [0, 0, 3],
        [8, 0, 7],
      ]),
      { radius: 3, strength: 0.9, falloff: 'linear', smooth: [true] },
    ),
  ]
}

/** El campo del modo laser es 2D: todo atractor vive en y = 0. */
function flatten(
  points: readonly [number, number, number][],
): [number, number, number][] {
  return points.map(([x, , z]) => [x, 0, z])
}

/** Proyecta al plano y = 0 las posiciones de un parche (modo laser). */
function flattenPatch(patch: AttractorPatch): AttractorPatch {
  return {
    ...patch,
    position: patch.position && new THREE.Vector3(patch.position.x, 0, patch.position.z),
    points: patch.points?.map((p) => new THREE.Vector3(p.x, 0, p.z)),
  }
}

export const useAppStore = create<AppState>((set) => ({
  mode: 'volume',
  baseShape: null,
  field: { ...DEFAULT_SPIKE_FIELD },
  attractors: initialAttractors(),
  selectedAttractorId: null,

  wave: { ...DEFAULT_WAVE_FIELD },
  waveAttractors: initialWaveAttractors(),
  selectedWaveAttractorId: null,

  laser: { ...DEFAULT_LASER },
  laserAttractors: initialLaserAttractors(),
  selectedLaserAttractorId: null,
  laserPreviewBed: false,
  laserImage: null,
  laserPiece: 'specimen',
  laserCrop: { ...DEFAULT_CROP },
  laserGuides: false,
  laserSnapGuides: false,
  specimenSurname: '',
  specimenNumber: 1,
  selectedPointIndex: null,
  gizmoMode: 'translate',

  setMode: (mode) => set({ mode, selectedPointIndex: null, gizmoMode: 'translate' }),

  setGizmoMode: (gizmoMode) => set({ gizmoMode }),

  setFieldParam: (key, value) => set((s) => ({ field: { ...s.field, [key]: value } })),

  setCombine: (combine) => set((s) => ({ field: { ...s.field, combine } })),

  toggleAlignToField: () =>
    set((s) => ({ field: { ...s.field, alignToField: !s.field.alignToField } })),

  addAttractor: (position) =>
    set((s) => {
      const a = createAttractor(new THREE.Vector3(position[0], position[1], position[2]))
      return {
        attractors: [...s.attractors, a],
        selectedAttractorId: a.id,
        selectedPointIndex: 0,
      }
    }),

  addAttractorCurve: (points) =>
    set((s) => {
      const a = createCurveAttractor(toVec3s(points), { smooth: [true] })
      return {
        attractors: [...s.attractors, a],
        selectedAttractorId: a.id,
        selectedPointIndex: 0,
      }
    }),

  updateAttractor: (id, patch) =>
    set((s) => ({
      attractors: s.attractors.map((a) =>
        a.id === id ? applyAttractorPatch(a, patch) : a,
      ),
    })),

  removeAttractor: (id) =>
    set((s) => ({
      attractors: s.attractors.filter((a) => a.id !== id),
      selectedAttractorId: s.selectedAttractorId === id ? null : s.selectedAttractorId,
      selectedPointIndex: s.selectedAttractorId === id ? null : s.selectedPointIndex,
    })),

  selectAttractor: (selectedAttractorId, pointIndex = null) =>
    set({
      selectedAttractorId,
      selectedPointIndex: selectedAttractorId ? pointIndex : null,
    }),

  setWaveParam: (key, value) => set((s) => ({ wave: { ...s.wave, [key]: value } })),

  setWaveCombine: (combine) => set((s) => ({ wave: { ...s.wave, combine } })),

  setWaveCurveRibs: (curveRibs) => set((s) => ({ wave: { ...s.wave, curveRibs } })),

  addWaveAttractor: (position) =>
    set((s) => {
      const a = createAttractor(new THREE.Vector3(position[0], position[1], position[2]))
      return {
        waveAttractors: [...s.waveAttractors, a],
        selectedWaveAttractorId: a.id,
        selectedPointIndex: 0,
      }
    }),

  addWaveAttractorCurve: (points) =>
    set((s) => {
      const a = createCurveAttractor(toVec3s(points), { smooth: [true] })
      return {
        waveAttractors: [...s.waveAttractors, a],
        selectedWaveAttractorId: a.id,
        selectedPointIndex: 0,
      }
    }),

  updateWaveAttractor: (id, patch) =>
    set((s) => ({
      waveAttractors: s.waveAttractors.map((a) =>
        a.id === id ? applyAttractorPatch(a, patch) : a,
      ),
    })),

  removeWaveAttractor: (id) =>
    set((s) => ({
      waveAttractors: s.waveAttractors.filter((a) => a.id !== id),
      selectedWaveAttractorId:
        s.selectedWaveAttractorId === id ? null : s.selectedWaveAttractorId,
      selectedPointIndex: s.selectedWaveAttractorId === id ? null : s.selectedPointIndex,
    })),

  selectWaveAttractor: (selectedWaveAttractorId, pointIndex = null) =>
    set({
      selectedWaveAttractorId,
      selectedPointIndex: selectedWaveAttractorId ? pointIndex : null,
    }),

  setLaserParam: (key, value) =>
    set((s) => ({
      laser: {
        ...s.laser,
        ...(key === 'moduleGapMm' && !s.laser.moduleSeparateGaps
          ? { moduleSeparateGaps: true, moduleGapYMm: s.laser.moduleGapMm }
          : {}),
        ...(key === 'moduleGapYMm' ? { moduleSeparateGaps: true } : {}),
        [key]: value,
      },
    })),

  setLaserOption: (key, value) => set((s) => ({ laser: { ...s.laser, [key]: value } })),

  // bisagra y modulo se piensan para TODA la pieza: al entrar, si la
  // distribucion era "solo con campo", pasa a "toda la pieza" (el campo
  // sigue modulando). Se puede volver a cambiar en el panel.
  setLaserFamily: (family) =>
    set((s) => ({
      laser: {
        ...s.laser,
        family,
        distribution:
          (family === 'hinge' || family === 'module') && s.laser.distribution === 'field'
            ? 'full'
            : s.laser.distribution,
      },
    })),

  setLaserMaterial: (materialId) =>
    set((s) => {
      const m = LASER_MATERIALS.find((mat) => mat.id === materialId)
      if (!m) return s
      return {
        laser: { ...s.laser, materialId, kerfMm: m.kerfMm, minBridgeMm: m.minBridgeMm },
      }
    }),

  setLaserCombine: (combine) => set((s) => ({ laser: { ...s.laser, combine } })),

  toggleLaserAlign: () =>
    set((s) => ({ laser: { ...s.laser, alignToField: !s.laser.alignToField } })),

  setLaserPreviewBed: (laserPreviewBed) => set({ laserPreviewBed }),

  setLaserImage: (laserImage) => set({ laserImage }),

  setLaserPiece: (laserPiece) => set({ laserPiece }),
  setLaserCrop: (patch) => set((s) => ({ laserCrop: { ...s.laserCrop, ...patch } })),

  setSpecimenSurname: (specimenSurname) => set({ specimenSurname }),

  setSpecimenNumber: (n) =>
    set({ specimenNumber: Math.min(99, Math.max(1, Math.round(n) || 1)) }),

  addLaserAttractor: (position) =>
    set((s) => {
      const a = createAttractor(new THREE.Vector3(position[0], 0, position[2]))
      return {
        laserAttractors: [...s.laserAttractors, a],
        selectedLaserAttractorId: a.id,
        selectedPointIndex: 0,
      }
    }),

  addLaserAttractorCurve: (points) =>
    set((s) => {
      const a = createCurveAttractor(toVec3s(flatten(points)), { smooth: [true] })
      return {
        laserAttractors: [...s.laserAttractors, a],
        selectedLaserAttractorId: a.id,
        selectedPointIndex: 0,
      }
    }),

  updateLaserAttractor: (id, patch) =>
    set((s) => ({
      laserAttractors: s.laserAttractors.map((a) =>
        a.id === id ? applyAttractorPatch(a, flattenPatch(patch)) : a,
      ),
    })),

  removeLaserAttractor: (id) =>
    set((s) => ({
      laserAttractors: s.laserAttractors.filter((a) => a.id !== id),
      selectedLaserAttractorId:
        s.selectedLaserAttractorId === id ? null : s.selectedLaserAttractorId,
      selectedPointIndex: s.selectedLaserAttractorId === id ? null : s.selectedPointIndex,
    })),

  selectLaserAttractor: (selectedLaserAttractorId, pointIndex = null) =>
    set({
      selectedLaserAttractorId,
      selectedPointIndex: selectedLaserAttractorId ? pointIndex : null,
    }),

  setBaseShape: (imported, fallbackWidthMm, fileName) => {
    const { pieces, mmPerUnit } = imported
    if (pieces.length === 0) return
    const widthMm = mmPerUnit ? rawPieceWidth(pieces[0]) * mmPerUnit : fallbackWidthMm
    set({ baseShape: fitPiece(pieces, 0, widthMm, fileName) })
  },

  selectBasePiece: (index) =>
    set((s) => {
      const b = s.baseShape
      if (!b || index === b.pieceIndex || !b.pieces[index]) return s
      const mmPerUnit = b.widthMm / rawPieceWidth(b.pieces[b.pieceIndex])
      return {
        baseShape: fitPiece(
          b.pieces,
          index,
          rawPieceWidth(b.pieces[index]) * mmPerUnit,
          b.fileName,
        ),
      }
    }),

  setBaseShapeWidthMm: (widthMm) =>
    set((s) => {
      if (!s.baseShape || widthMm <= 0) return s
      const factor = widthMm / s.baseShape.widthMm
      const scaled = rescaleBoundary(s.baseShape.outer, s.baseShape.holes, factor)
      return {
        baseShape: {
          ...s.baseShape,
          outer: scaled.outer,
          holes: scaled.holes,
          widthMm: s.baseShape.widthMm * factor,
          heightMm: s.baseShape.heightMm * factor,
        },
      }
    }),

  clearBaseShape: () => set({ baseShape: null }),

  loadProject: (p) =>
    set({
      ...p,
      selectedAttractorId: null,
      selectedWaveAttractorId: null,
      selectedLaserAttractorId: null,
      selectedPointIndex: null,
    }),

  reset: () =>
    set({
      mode: 'volume',
      baseShape: null,
      field: { ...DEFAULT_SPIKE_FIELD },
      attractors: initialAttractors(),
      selectedAttractorId: null,
      wave: { ...DEFAULT_WAVE_FIELD },
      waveAttractors: initialWaveAttractors(),
      selectedWaveAttractorId: null,
      laser: { ...DEFAULT_LASER },
      laserAttractors: initialLaserAttractors(),
      selectedLaserAttractorId: null,
      laserPreviewBed: false,
      laserImage: null,
      laserPiece: 'specimen',
      laserCrop: { ...DEFAULT_CROP },
      laserGuides: false,
      laserSnapGuides: false,
      specimenNumber: 1,
      selectedPointIndex: null,
      gizmoMode: 'translate',
    }),
}))

/**
 * Lado mayor (mm) de la pieza del modo Corte laser: la probeta, la base
 * importada o la medida libre. Mismo criterio que App/LaserPanel.
 */
export function laserExtentMm(
  s: Pick<AppState, 'laserPiece' | 'baseShape' | 'laser'>,
): number {
  if (s.laserPiece === 'specimen') return SPECIMEN_SIZE_MM
  if (s.baseShape) return Math.max(s.baseShape.widthMm, s.baseShape.heightMm)
  return Math.max(s.laser.sheetWidthMm, s.laser.sheetHeightMm)
}

// Cuando la pieza del modo laser cambia de tamano (importar una base, elegir
// otra pieza, cambiar su ancho, pasar de probeta a medida libre) los
// atractores se escalan igual: el diseno sigue cubriendo la pieza en vez de
// quedar como un parche de 200 mm al centro de una falda de 1,2 m. No se
// escala si la misma actualizacion ya reemplazo los atractores (reset).
useAppStore.subscribe((s, prev) => {
  const next = laserExtentMm(s)
  const before = laserExtentMm(prev)
  if (s.laserAttractors !== prev.laserAttractors) return
  if (!(next > 0) || !(before > 0) || Math.abs(next / before - 1) < 1e-9) return
  const factor = next / before
  useAppStore.setState({
    laserAttractors: s.laserAttractors.map((a) => scaleAttractor(a, factor)),
  })
})
