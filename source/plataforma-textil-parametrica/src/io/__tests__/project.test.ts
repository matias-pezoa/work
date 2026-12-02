import { afterEach, describe, expect, it } from 'vitest'
import * as THREE from 'three'
import * as pdfjs from 'pdfjs-dist/legacy/build/pdf.mjs'
import { useAppStore } from '../../state/store'
import { buildLaserCut, DEFAULT_LASER } from '../../geometry/laserCut'
import { createAttractor, createCurveAttractor } from '../../geometry/attractionField'
import {
  findEmbeddedProject,
  parseProject,
  projectChunks,
  serializeProject,
  type ProjectState,
} from '../project'
import {
  laserToAi,
  laserToDxf,
  laserToPdf,
  laserToSvg,
  setProjectEmbed,
} from '../exportLaser'

function sampleState(): ProjectState {
  const st = useAppStore.getState()
  st.reset()
  st.setMode('laser')
  st.setLaserPiece('custom')
  st.setBaseShape(
    {
      pieces: [
        {
          outer: [
            [0, 0],
            [400, 0],
            [400, 300],
            [0, 300],
          ],
          holes: [],
        },
      ],
      mmPerUnit: 1,
    },
    200,
    'falda.dxf',
  )
  st.setLaserFamily('module')
  st.setLaserOption('moduleAdaptive', true)
  st.setLaserParam('moduleGapMm', 7)
  st.setLaserCrop({ enabled: true, cx: 40, cz: -20, w: 150 })
  st.setLaserImage({
    width: 2,
    height: 2,
    lum: Float32Array.from([0, 0.5, 1, 0.25]),
    previewUrl: 'data:x',
    fileName: 'foto.png',
  })
  useAppStore.setState({
    laserAttractors: [
      createAttractor(new THREE.Vector3(1, 0, 2), { radius: 5 }),
      createCurveAttractor([new THREE.Vector3(0, 0, 0), new THREE.Vector3(3, 0, 1)]),
    ],
  })
  return useAppStore.getState()
}

describe('proyecto .mpp', () => {
  afterEach(() => setProjectEmbed(null))

  it('guardar y abrir deja el mismo proyecto (con los Vector3 rearmados)', () => {
    const s = sampleState()
    const p = parseProject(serializeProject(s))
    expect(p.mode).toBe('laser')
    expect(p.laserPiece).toBe('custom')
    expect(p.laser.family).toBe('module')
    expect(p.laser.moduleAdaptive).toBe(true)
    expect(p.laser.moduleGapMm).toBe(7)
    expect(p.laserCrop).toEqual(s.laserCrop)
    expect(p.baseShape).toEqual(s.baseShape)
    expect(p.laserAttractors).toHaveLength(2)
    const a = p.laserAttractors[0]
    expect(a.kind === 'point' && a.position instanceof THREE.Vector3).toBe(true)
    expect(a.kind === 'point' && a.position.toArray()).toEqual([1, 0, 2])
    const c = p.laserAttractors[1]
    expect(c.kind === 'curve' && c.points[1] instanceof THREE.Vector3).toBe(true)
    // imagen: luminancia en 8 bits; la vista previa la rearma la UI.
    expect(Array.from(p.laserImage!.lum).map((v) => Math.round(v * 255))).toEqual([
      0, 128, 255, 64,
    ])
    expect(p.laserImage!.previewUrl).toBe('')
  })

  it('un proyecto viejo sin parametros nuevos abre con los valores por defecto', () => {
    const old = JSON.stringify({
      format: 'mpp',
      version: 1,
      state: { mode: 'laser', laser: { family: 'scales' } },
    })
    const p = parseProject(old)
    expect(p.laser.family).toBe('scales')
    expect(p.laser.edgeMarginMm).toBe(DEFAULT_LASER.edgeMarginMm)
    expect(p.laserAttractors).toEqual([])
    expect(p.baseShape).toBeNull()
  })

  it('un archivo que no es proyecto da un error claro', () => {
    expect(() => parseProject('hola')).toThrow(/proyecto/)
    expect(() => parseProject('{"format":"otro"}')).toThrow(/proyecto/)
  })

  it('va incrustado en SVG, DXF, AI y PDF y se recupera identico', async () => {
    const text = serializeProject(sampleState())
    setProjectEmbed(() => projectChunks(text))
    const r = buildLaserCut(
      [createAttractor(new THREE.Vector3(0, 0, 0), { radius: 6 })],
      { ...DEFAULT_LASER, family: 'perforation' },
    )
    const files = {
      svg: laserToSvg(r, 'x'),
      dxf: laserToDxf(r),
      ai: laserToAi(r, 'x'),
      pdf: laserToPdf(r, 'x'),
    }
    for (const content of Object.values(files))
      expect(findEmbeddedProject(content)).toBe(text)
    // el PDF sigue siendo valido con el proyecto adentro.
    const task = pdfjs.getDocument({ data: new TextEncoder().encode(files.pdf) })
    const doc = await task.promise
    expect(doc.numPages).toBe(1)
    await task.destroy()
    // sin proyecto incrustado no se encuentra nada.
    setProjectEmbed(null)
    expect(findEmbeddedProject(laserToSvg(r, 'x'))).toBeNull()
  })
})
