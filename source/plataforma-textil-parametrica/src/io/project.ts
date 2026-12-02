/**
 * Proyecto nativo (.mpp): todo lo editable de la plataforma en un JSON
 * versionado — modo, parametros de los tres modos, atractores, base
 * personalizada (todas sus piezas), imagen, modulo dibujado, probeta
 * recortada. "Abrir proyecto" lo deja exactamente como estaba.
 *
 * Tambien viaja INCRUSTADO en los vectores exportados (`projectChunks`):
 * metadatos del SVG, comentarios del AI/PDF y comentarios 999 del DXF, que
 * los programas de corte ignoran. Asi un archivo descargado con esta version
 * se puede volver a abrir y editar (`findEmbeddedProject`). Un vector sin
 * proyecto incrustado (exportado antes, o de otro programa) no se puede
 * rearmar: solo tiene lineas, no los parametros que las generaron.
 *
 * Funciones puras (sin DOM): la vista previa de la imagen la rearma la UI.
 */
import type { Attractor } from '../geometry/attractionField'
import { reviveAttractor } from '../geometry/attractionField'
import { DEFAULT_LASER } from '../geometry/laserCut'
import { DEFAULT_SPIKE_FIELD } from '../geometry/spikeField'
import { DEFAULT_WAVE_FIELD } from '../geometry/waveField'
import type { ImportedImage } from './importImage'
import { DEFAULT_CROP, type AppState } from '../state/store'

export const PROJECT_EXTENSION = '.mpp'
const FORMAT = 'mpp'
const VERSION = 1
/** Prefijo de cada trozo incrustado en un vector exportado. */
const CHUNK_PREFIX = 'MPP:'
const CHUNK_LEN = 200

/** Lo que se guarda del estado (sin selecciones ni preferencias de vista). */
export type ProjectState = Pick<
  AppState,
  | 'mode'
  | 'baseShape'
  | 'field'
  | 'attractors'
  | 'wave'
  | 'waveAttractors'
  | 'laser'
  | 'laserAttractors'
  | 'laserPreviewBed'
  | 'laserImage'
  | 'laserPiece'
  | 'laserCrop'
  | 'laserGuides'
  | 'laserSnapGuides'
  | 'specimenSurname'
  | 'specimenNumber'
>

interface StoredImage {
  width: number
  height: number
  /** Luminancia en 8 bits (0..255), base64. */
  lum: string
  fileName: string
}

interface ProjectFile {
  format: typeof FORMAT
  version: number
  app: string
  savedAt: string
  state: Omit<ProjectState, 'laserImage'> & { laserImage: StoredImage | null }
}

// ------------------------------------------------------------ base64

function bytesToBase64(bytes: Uint8Array): string {
  let s = ''
  for (let i = 0; i < bytes.length; i += 0x8000)
    s += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  return btoa(s)
}

function base64ToBytes(b64: string): Uint8Array {
  const s = atob(b64)
  const out = new Uint8Array(s.length)
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i)
  return out
}

const utf8ToBase64 = (text: string) => bytesToBase64(new TextEncoder().encode(text))
const base64ToUtf8 = (b64: string) => new TextDecoder().decode(base64ToBytes(b64))

// ------------------------------------------------------------ guardar / abrir

export function serializeProject(s: ProjectState, now = new Date()): string {
  const image = s.laserImage
  const file: ProjectFile = {
    format: FORMAT,
    version: VERSION,
    app: 'Plataforma parametrica textil',
    savedAt: now.toISOString(),
    state: {
      mode: s.mode,
      baseShape: s.baseShape,
      field: s.field,
      attractors: s.attractors,
      wave: s.wave,
      waveAttractors: s.waveAttractors,
      laser: s.laser,
      laserAttractors: s.laserAttractors,
      laserPreviewBed: s.laserPreviewBed,
      laserImage: image && {
        width: image.width,
        height: image.height,
        lum: bytesToBase64(Uint8Array.from(image.lum, (v) => Math.round(v * 255))),
        fileName: image.fileName,
      },
      laserPiece: s.laserPiece,
      laserCrop: s.laserCrop,
      laserGuides: s.laserGuides,
      laserSnapGuides: s.laserSnapGuides,
      specimenSurname: s.specimenSurname,
      specimenNumber: s.specimenNumber,
    },
  }
  // THREE.Vector3 se guarda como {x, y, z}; reviveAttractor lo rearma al abrir.
  return JSON.stringify(file)
}

const isObj = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v)

function attractorsFrom(v: unknown): Attractor[] {
  if (!Array.isArray(v)) return []
  return v
    .filter(
      (a): a is Attractor =>
        isObj(a) &&
        typeof a.id === 'string' &&
        (a.kind === 'point'
          ? isObj(a.position)
          : a.kind === 'curve' && Array.isArray(a.points)),
    )
    .map(reviveAttractor)
}

/**
 * Lee un .mpp. Completa con los valores por defecto lo que falte (un
 * proyecto guardado con una version anterior sigue abriendo). La imagen
 * vuelve sin vista previa (`previewUrl` vacio): la arma la UI.
 */
export function parseProject(text: string): ProjectState {
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch {
    throw new Error('El archivo no es un proyecto valido (.mpp).')
  }
  if (!isObj(raw) || raw.format !== FORMAT || !isObj(raw.state))
    throw new Error('El archivo no es un proyecto de la plataforma (.mpp).')
  if (typeof raw.version === 'number' && raw.version > VERSION)
    throw new Error('El proyecto se guardo con una version mas nueva de la plataforma.')
  const st = raw.state
  const img = isObj(st.laserImage) ? (st.laserImage as unknown as StoredImage) : null
  const laserImage: ImportedImage | null =
    img && typeof img.lum === 'string'
      ? {
          width: img.width,
          height: img.height,
          lum: Float32Array.from(base64ToBytes(img.lum), (b) => b / 255),
          previewUrl: '',
          fileName: img.fileName ?? 'imagen',
        }
      : null
  const mode = st.mode === 'wave' || st.mode === 'laser' ? st.mode : 'volume'
  return {
    mode,
    baseShape: (isObj(st.baseShape) ? st.baseShape : null) as ProjectState['baseShape'],
    field: { ...DEFAULT_SPIKE_FIELD, ...(isObj(st.field) ? st.field : {}) },
    attractors: attractorsFrom(st.attractors),
    wave: { ...DEFAULT_WAVE_FIELD, ...(isObj(st.wave) ? st.wave : {}) },
    waveAttractors: attractorsFrom(st.waveAttractors),
    laser: { ...DEFAULT_LASER, ...(isObj(st.laser) ? st.laser : {}) },
    laserAttractors: attractorsFrom(st.laserAttractors),
    laserPreviewBed: st.laserPreviewBed === true,
    laserImage,
    laserPiece: st.laserPiece === 'custom' ? 'custom' : 'specimen',
    laserCrop: { ...DEFAULT_CROP, ...(isObj(st.laserCrop) ? st.laserCrop : {}) },
    laserGuides: st.laserGuides === true,
    laserSnapGuides: st.laserSnapGuides === true,
    specimenSurname: typeof st.specimenSurname === 'string' ? st.specimenSurname : '',
    specimenNumber: typeof st.specimenNumber === 'number' ? st.specimenNumber : 1,
  }
}

// ------------------------------------------------------------ incrustado en vectores

/** El proyecto en trozos `MPP:<base64>` para incrustar en un vector. */
export function projectChunks(projectText: string): string[] {
  const b64 = utf8ToBase64(projectText)
  const out: string[] = []
  for (let i = 0; i < b64.length; i += CHUNK_LEN)
    out.push(CHUNK_PREFIX + b64.slice(i, i + CHUNK_LEN))
  return out
}

/** Busca un proyecto incrustado en el texto de un vector exportado (null si no hay). */
export function findEmbeddedProject(fileText: string): string | null {
  const parts = [...fileText.matchAll(/MPP:([A-Za-z0-9+/=]+)/g)].map((m) => m[1])
  if (parts.length === 0) return null
  try {
    return base64ToUtf8(parts.join(''))
  } catch {
    return null
  }
}
