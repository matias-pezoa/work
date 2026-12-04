/** Panel del modo Corte laser: cortes y calados parametricos sobre una pieza plana. */
import { useId, useState, type ReactNode } from 'react'
import { useAppStore } from '../state/store'
import { importImageFile } from '../io/importImage'
import { IMAGE_MODE_LABELS, type ImageMode } from '../geometry/laserImage'
import { ParamSlider } from './ParamSlider'
import { Tip } from './Tip'
import { AttractorEditor } from './AttractorEditor'
import { ModuleEditor } from './ModuleEditor'
import { useAttractorSet } from '../state/attractorSets'
import { BaseShapeImporter } from './BaseShapeImporter'
import {
  CENTER_UI_PARAMS,
  DISTRIBUTION_LABELS,
  ELEMENT_FAMILIES,
  FAMILY_LABELS,
  FAMILY_UI_PARAMS,
  FIELD_LASER_UI_PARAMS,
  hingeAsModule,
  hingeUiParams,
  LAYOUT_UI_PARAMS,
  GRID_OFFSET_UI_PARAMS,
  MIN_FEATURE_MM,
  RADIAL_UI_PARAMS,
  SHEET_UI_PARAMS,
  EDGE_MARGIN_PARAM,
  SYMMETRY_ORDER_PARAM,
  BED_UI_PARAMS,
  IMAGE_BITMAP_UI_PARAMS,
  IMAGE_HALFTONE_UI_PARAMS,
  IMAGE_PLACE_UI_PARAMS,
  IMAGE_TONE_UI_PARAMS,
  layersUiParams,
} from '../geometry/laserCut'
import type {
  LaserCutResult,
  LaserDistribution,
  LaserFamily,
  LaserParam,
} from '../geometry/laserCut'
import {
  CELL_FLIP_LABELS,
  HINGE_LABELS,
  hingeLatticeKind,
  hingeRowElement,
  LAYOUT_LABELS,
  meanderElement,
  moduleBounds,
  SYMMETRY_LABELS,
  trianglesElement,
  type CellFlip,
  type HingePattern,
  type LaserLayout,
  type LaserSymmetry,
  type Shape,
} from '../geometry/laserPattern'
import {
  buildSwatchSheet,
  SWATCH_SPACINGS_MM,
  type SwatchVariant,
} from '../geometry/laserSwatch'
import {
  CLO_SLOT_PARAM,
  downloadBedAi,
  downloadBedDxf,
  downloadBedJpg,
  downloadBedPdf,
  downloadBedSvg,
  downloadLaserAi,
  downloadLaserDxf,
  downloadLaserJpg,
  downloadSpecimenCrop,
  downloadZip,
  laserBundleFiles,
  type JpgBackground,
  downloadLaserPdf,
  downloadLaserSvg,
  downloadSwatchSvg,
} from '../io/exportLaser'
import type { BedLayout } from '../geometry/laserBed'
import {
  LAYER_EDGE_LABELS,
  LAYER_JOIN_LABELS,
  type LayerEdge,
  type LayerJoin,
} from '../geometry/laserLayers'
import { mmToThree } from '../utils/units'
import {
  SPECIMEN_SIZE_MM,
  specimenFileName,
  surnameSlug,
} from '../geometry/laserSpecimens'
import { cropToSpecimen } from '../geometry/laserCrop'
import { PROJECT_EXTENSION, serializeProject } from '../io/project'

interface LaserPanelProps {
  result: LaserCutResult
  /** El diseno se esta recalculando (worker): lo que se ve es el anterior. */
  pending?: boolean
  /** Familia capas: piezas distribuidas en la cama (null en las demas). */
  bed: BedLayout | null
  /** Puas del modo Volumen disponibles para la familia "huella". */
  spikeCount: number
}

/** Que hace cada patron, en lenguaje simple. */
const FAMILY_HINTS: Record<LaserFamily, string> = {
  perforation:
    'Agujeros repetidos por la pieza. Cerca de los atractores crecen; con "Alargamiento" se vuelven ranuras.',
  kirigami:
    'Cortes rectos alternados: al tirar la pieza se estira hacia los dos lados (auxetico).',
  scales: 'Cortes en arco: las lenguetas se levantan como escamas al curvar la pieza.',
  hinge:
    'Filas de cortes que vuelven flexible un material rigido. Filas mas juntas = mas flexible (y mas fragil).',
  module:
    'Dibuja tu propio modulo en la celda y se repite por toda la pieza. Linea abierta = corte; cerrada = calado.',
  layers:
    'Capas concentricas, como curvas de nivel: cada capa es una pieza suelta para apilar. Se exportan repartidas en la cama del laser.',
  image: 'Carga una imagen: las zonas oscuras se vuelven calados.',
  footprint:
    'Un calado en la base de cada pua del modo Volumen, para anclar la impresion 3D a la tela.',
}

/** Que significa cada opcion de "Donde cambia el patron". */
const DISTRIBUTION_HINTS: Record<LaserDistribution, string> = {
  uniform: 'El patron es igual en toda la pieza.',
  full: 'El patron cubre toda la pieza y cambia de tamano cerca de los atractores (puntos y curvas que dibujas en la vista).',
  field:
    'El patron aparece solo cerca de los atractores (puntos y curvas que dibujas en la vista).',
}

const SYMMETRY_HINT: Record<LaserSymmetry, string> = {
  none: '',
  mirrorX: 'Cada atractor se refleja en el eje vertical que pasa por el centro.',
  mirrorZ: 'Cada atractor se refleja en el eje horizontal que pasa por el centro.',
  mirrorXZ: 'Reflejo en ambos ejes: cuatro copias de cada atractor.',
  rotational: 'N copias de cada atractor giradas alrededor del centro.',
  kaleido: 'N copias giradas y sus reflejos (2N): un caleidoscopio.',
}

const SPECIMEN_NUMBER_PARAM = {
  key: 'specimenNumber',
  label: 'Numero de probeta',
  min: 1,
  max: 50,
  step: 1,
  default: 1,
  unit: '-',
} as const

/** Recuadro de la probeta recortada de una pieza grande (export). */
const CROP_W_PARAM = {
  key: 'cropW',
  label: 'Probeta: ancho',
  min: 20,
  max: 1000,
  step: 1,
  default: 200,
  unit: 'mm',
} as const
const CROP_H_PARAM = { ...CROP_W_PARAM, key: 'cropH', label: 'Probeta: alto' } as const
const CROP_MARGIN_PARAM = {
  key: 'cropMargin',
  label: 'Probeta: margen interior',
  min: 0,
  max: 50,
  step: 1,
  default: 10,
  unit: 'mm',
} as const

/** Botones de JPG: dibujo negro sobre blanco o blanco sobre negro. */
const JPG_LABELS: Record<JpgBackground, string> = {
  white: 'JPG fondo blanco',
  black: 'JPG fondo negro',
}

export function LaserPanel({
  result,
  pending = false,
  bed,
  spikeCount,
}: LaserPanelProps) {
  const laserGuides = useAppStore((s) => s.laserGuides)
  const laserSnapGuides = useAppStore((s) => s.laserSnapGuides)
  const laser = useAppStore((s) => s.laser)
  const setParam = useAppStore((s) => s.setLaserParam)
  const setOption = useAppStore((s) => s.setLaserOption)
  const setFamily = useAppStore((s) => s.setLaserFamily)
  const setCombine = useAppStore((s) => s.setLaserCombine)
  const toggleAlign = useAppStore((s) => s.toggleLaserAlign)
  const previewBed = useAppStore((s) => s.laserPreviewBed)
  const setPreviewBed = useAppStore((s) => s.setLaserPreviewBed)
  const piece = useAppStore((s) => s.laserPiece)
  const setPiece = useAppStore((s) => s.setLaserPiece)
  const surname = useAppStore((s) => s.specimenSurname)
  const setSurname = useAppStore((s) => s.setSpecimenSurname)
  const specimenNumber = useAppStore((s) => s.specimenNumber)
  const setSpecimenNumber = useAppStore((s) => s.setSpecimenNumber)

  const attractorSet = useAttractorSet('laser')
  const baseShape = useAppStore((s) => s.baseShape)

  const family = laser.family
  const specimen = piece === 'specimen'
  const laserImage = useAppStore((s) => s.laserImage)
  const imageField = laser.imgAsField && laserImage !== null && family !== 'image'
  const usesField = family !== 'footprint' && family !== 'image'
  const usesElements = ELEMENT_FAMILIES.has(family)
  const usesAlign = family === 'perforation' || family === 'scales' || family === 'module'
  const usesCellFlip = family === 'hinge' || family === 'module'
  const usesCenter =
    (usesElements && laser.layout === 'radial') ||
    (family === 'layers' && laser.layerJoin === 'center') ||
    laser.symmetry !== 'none'
  // el centro arrastrado puede quedar fuera de la pieza o de la vista: un
  // boton visible lo devuelve al medio (desplazamiento 0, 0).
  const centerMoved = laser.centerXMm !== 0 || laser.centerZMm !== 0
  const resetCenterButton = (
    <button
      type="button"
      className="ghost"
      disabled={!centerMoved}
      onClick={() => {
        setParam('centerXMm', 0)
        setParam('centerZMm', 0)
      }}
    >
      {centerMoved
        ? 'Volver el centro al medio de la pieza'
        : 'Centro en el medio de la pieza'}
    </button>
  )
  const editorPlaneSize = mmToThree(
    specimen ? SPECIMEN_SIZE_MM : (baseShape?.widthMm ?? laser.sheetWidthMm),
  )

  const slider = (p: LaserParam) => (
    <ParamSlider
      key={p.key}
      param={p}
      tip={sliderTips[p.key]}
      value={
        p.key === 'moduleGapYMm' && !laser.moduleSeparateGaps
          ? laser.moduleGapMm
          : laser[p.key]
      }
      onChange={(v) => setParam(p.key, v)}
    />
  )

  // el generador nunca deja un corte a menos del puente (+ medio kerf) del borde.
  const marginFloorMm = result.bridgeMm + Math.max(0, laser.kerfMm) / 2
  // descripciones de algunos sliders: aparecen al pasar el mouse por el nombre.
  const gapTip =
    'De -40 a 40 mm. Los valores negativos intercalan los modulos; puedes escribirlos directamente en el valor numerico.'
  const sliderTips: Partial<Record<LaserParam['key'], ReactNode>> = {
    edgeMarginMm: (
      <>
        Zona libre de cortes junto al borde. Si el molde ya trae 1 cm de costura, 20 mm
        deja 1 cm libre dentro de la linea de costura para coser.
        {laser.edgeMarginMm < marginFloorMm &&
          ` Minimo real: ${marginFloorMm.toFixed(1)} mm (el puente de material, para que ningun calado corte el borde).`}
      </>
    ),
    moduleGapMm: gapTip,
    moduleGapYMm: gapTip,
    centerXMm:
      'El centro tambien se arrastra en la vista (cruz); doble clic sobre ella la devuelve al centro de la pieza.',
    imgScale: 'La imagen cubre la pieza: usa zoom y desplazamiento para encuadrarla.',
  }

  const who = surnameSlug(surname)
  const filename = specimen
    ? specimenFileName(surname, specimenNumber)
    : who
      ? `${who}_pieza`
      : family === 'hinge'
        ? `corte-laser-bisagra-${laser.hingePattern}`
        : `corte-laser-${family}`
  // paso de la grilla de modulos, en unidades de la celda de dibujo (mismo
  // calculo que buildModule): el editor dibuja a los vecinos a esa distancia.
  const moduleReq = Math.max(laser.moduleGapMm, result.bridgeMm) + laser.kerfMm
  const moduleBox = moduleBounds(laser.module)
  const moduleW = Math.max(laser.moduleWMm, 1)
  const moduleH = Math.max(laser.moduleHMm, 1)
  const modulePitch: [number, number] =
    laser.moduleProportional && moduleBox
      ? [
          moduleBox.maxX - moduleBox.minX + moduleReq / moduleW,
          moduleBox.maxZ - moduleBox.minZ + moduleReq / moduleW,
        ]
      : [(moduleW + moduleReq) / moduleW, (moduleH + moduleReq) / moduleH]
  // la probeta se nombra con el apellido: sin el no se exporta.
  const named = !specimen || who !== ''
  // mientras se recalcula no se exporta: saldria el diseno anterior.
  const canExport = named && !pending
  const empty = result.calados + result.cortes === 0
  // la probeta se exporta sin aire: el archivo mide 200 x 200 mm.
  const pad = specimen ? 0 : undefined
  // CLO3D solo corta poligonos cerrados: los cortes abiertos salen como ranura.
  const [forClo, setForClo] = useState(false)
  const [cloSlotMm, setCloSlotMm] = useState(CLO_SLOT_PARAM.default)
  const openCuts = result.paths.filter((p) => !p.closed).length
  const exportName = forClo ? `${filename}_clo3d` : filename
  // cloExport (Clipper2) se carga recien al exportar para CLO3D.
  const forExport = async <T extends Pick<LaserCutResult, 'paths'>>(r: T): Promise<T> => {
    if (!forClo) return r
    const { closeOpenCuts } = await import('../io/cloExport')
    return closeOpenCuts(r, cloSlotMm)
  }
  // probeta recortada de esta pieza (recuadro arrastrable en la vista).
  const crop = useAppStore((s) => s.laserCrop)
  const setCrop = useAppStore((s) => s.setLaserCrop)
  const canCrop = !specimen && family !== 'layers'
  const cropOn = canCrop && crop.enabled
  const specimenName = `${exportName}_probeta`
  const cropSpecimen = () =>
    cropToSpecimen(result, crop, crop.marginMm, laser.kerfCompensation ? laser.kerfMm : 0)
  const [zipBusy, setZipBusy] = useState(false)
  // ZIP: todos los formatos de la pieza (o la cama) y, si esta activa, la probeta.
  const packZip = async () => {
    setZipBusy(true)
    try {
      const files =
        family === 'layers'
          ? bed
            ? await laserBundleFiles(await forExport(bed), exportName, {
                labels: bed.labels,
                frames: bed.frames,
              })
            : []
          : await laserBundleFiles(await forExport(result), exportName, { padMm: pad })
      if (cropOn)
        files.push(
          ...(await laserBundleFiles(await forExport(cropSpecimen()), specimenName, {
            padMm: 0,
          })),
        )
      // el proyecto editable va siempre en el paquete.
      files.push({
        name: `${exportName}${PROJECT_EXTENSION}`,
        data: new TextEncoder().encode(serializeProject(useAppStore.getState())),
      })
      if (files.length) downloadZip(files, exportName)
    } finally {
      setZipBusy(false)
    }
  }

  const downloadSwatch = (variant: SwatchVariant) =>
    downloadSwatchSvg(
      buildSwatchSheet(laser, variant),
      variant === 'spacing'
        ? `muestrario-kerf-${laser.hingePattern}`
        : 'muestrario-kerf-patrones',
    )

  return (
    <div className="panel">
      <section>
        <h3>
          <Tip
            text={
              specimen
                ? 'Un cuadrado de 20 x 20 cm listo para cortar. Disena el patron como en cualquier pieza.'
                : 'Elige el tamano de la pieza o importa su contorno (SVG, DXF o PDF).'
            }
          >
            1 · Pieza
          </Tip>
        </h3>
        <div className="seg">
          <button
            type="button"
            className={specimen ? 'active' : ''}
            onClick={() => setPiece('specimen')}
          >
            Probeta 20 x 20 cm
          </button>
          <button
            type="button"
            className={!specimen ? 'active' : ''}
            onClick={() => setPiece('custom')}
          >
            Otra medida o forma
          </button>
        </div>
        {!specimen && !baseShape && family !== 'footprint' && SHEET_UI_PARAMS.map(slider)}
        {!specimen && <BaseShapeImporter />}
        {slider(EDGE_MARGIN_PARAM)}
        {family !== 'footprint' && family !== 'layers' && (
          <>
            <label className="check">
              <input
                type="checkbox"
                checked={laser.edgeClip}
                onChange={() => setOption('edgeClip', !laser.edgeClip)}
              />
              <Tip
                text={
                  <>
                    Encendido: los modulos que cruzan el margen se recortan justo en su
                    linea (el patron llega hasta el margen sin pasarlo). Apagado: un
                    modulo que cruza el margen se elimina completo.
                    {laser.edgeClip &&
                      result.clippedByEdge > 0 &&
                      ` Ahora: ${result.clippedByEdge} recortado(s).`}
                  </>
                }
              >
                Recortar en el margen (no eliminar)
              </Tip>
            </label>
          </>
        )}
      </section>

      <section>
        <h3>
          <Tip text={FAMILY_HINTS[family]}>2 · Patron</Tip>
        </h3>
        <div className="seg seg-grid seg-grid-3">
          {(Object.keys(FAMILY_LABELS) as LaserFamily[]).map((f) => (
            <button
              key={f}
              type="button"
              className={family === f ? 'active' : ''}
              onClick={() => setFamily(f)}
            >
              {FAMILY_LABELS[f]}
            </button>
          ))}
        </div>
        {family === 'footprint' && spikeCount === 0 && (
          <p className="hint error">
            El modo Volumen no tiene puas: no hay huellas que cortar.
          </p>
        )}

        {family === 'hinge' && (
          <>
            <div className="seg seg-grid seg-grid-3 hinge-patterns">
              {(Object.keys(HINGE_LABELS) as HingePattern[]).map((h) => (
                <button
                  key={h}
                  type="button"
                  className={laser.hingePattern === h ? 'active' : ''}
                  onClick={() => setOption('hingePattern', h)}
                >
                  <HingeIcon pattern={h} />
                  {HINGE_LABELS[h]}
                </button>
              ))}
            </div>
            {hingeUiParams(laser.hingePattern).map(slider)}
          </>
        )}

        {family === 'layers' && (
          <>
            <div className="seg">
              {(Object.keys(LAYER_JOIN_LABELS) as LayerJoin[]).map((j) => (
                <button
                  key={j}
                  type="button"
                  className={laser.layerJoin === j ? 'active' : ''}
                  onClick={() => setOption('layerJoin', j)}
                >
                  <Tip
                    focusable={false}
                    text={
                      j === 'center'
                        ? 'Las capas rodean el centro (la cruz en la vista) y comparten un agujero central.'
                        : 'Las capas nacen de la arista elegida, como hojas de un cuaderno.'
                    }
                  >
                    {LAYER_JOIN_LABELS[j]}
                  </Tip>
                </button>
              ))}
            </div>
            {laser.layerJoin === 'edge' && (
              <div className="seg">
                {(Object.keys(LAYER_EDGE_LABELS) as LayerEdge[]).map((e) => (
                  <button
                    key={e}
                    type="button"
                    className={laser.layerEdge === e ? 'active' : ''}
                    onClick={() => setOption('layerEdge', e)}
                  >
                    {LAYER_EDGE_LABELS[e]}
                  </button>
                ))}
              </div>
            )}
            {layersUiParams(laser.layerJoin).map(slider)}
          </>
        )}

        {family === 'module' && (
          <ModuleEditor
            module={laser.module}
            cellW={laser.moduleWMm}
            cellH={laser.moduleProportional ? laser.moduleWMm : laser.moduleHMm}
            pitch={modulePitch}
            stagger={laser.moduleStagger}
            onChange={(m) => setOption('module', m)}
            onFromHinge={() => setOption('module', hingeAsModule(laser))}
          />
        )}

        {family === 'module' && (
          <label className="check">
            <input
              type="checkbox"
              checked={laser.moduleProportional}
              onChange={() => setOption('moduleProportional', !laser.moduleProportional)}
            />
            <Tip text="El dibujo se agranda igual en ancho y alto, sin deformar la geometria original.">
              Mantener proporcion del modulo
            </Tip>
          </label>
        )}
        {family === 'module' && (
          <>
            <label className="check">
              <input
                type="checkbox"
                checked={laser.moduleAdaptive}
                onChange={() => setOption('moduleAdaptive', !laser.moduleAdaptive)}
              />
              <Tip text="Sin grilla fija: los modulos se acomodan en filas, cada uno a la separacion elegida del anterior segun su tamano. Donde son chicos las filas se juntan y entran muchos mas. Apagado: grilla fija, con el paso del modulo mas grande.">
                Densidad adaptativa
              </Tip>
            </label>
            {
              <>
                <label className="check">
                  <input
                    type="checkbox"
                    checked={laser.moduleAnchor}
                    onChange={() => setOption('moduleAnchor', !laser.moduleAnchor)}
                  />
                  <Tip text="En el punto atractor queda un modulo derecho y todas las filas crecen desde el (con varios puntos, desde el primero de la lista); al orientar por atractores, los modulos apuntan hacia el punto. Las lineas atractoras no anclan. Apagado: las filas crecen desde el centro de la pieza.">
                    Anclar al atractor
                  </Tip>
                </label>
              </>
            }
          </>
        )}
        {(family === 'module'
          ? FAMILY_UI_PARAMS.module
              .filter((p) => !(laser.moduleProportional && p.key === 'moduleHMm'))
              .map((p) =>
                laser.moduleProportional && p.key === 'moduleWMm'
                  ? { ...p, label: 'Modulo: tamano' }
                  : p,
              )
          : FAMILY_UI_PARAMS[family]
        ).map(slider)}
        {family === 'module' && !laser.moduleAdaptive && (
          <>
            <label className="check">
              <input
                type="checkbox"
                checked={laser.moduleBoolean}
                onChange={() => setOption('moduleBoolean', !laser.moduleBoolean)}
              />
              <Tip
                text={
                  <>
                    Si un modulo choca con otro (girado o mas grande que su lugar), se le
                    resta la zona a menos de la separacion: entre ambos queda siempre la
                    separacion. Apagado: el modulo se achica hasta entrar en su lugar.
                    {laser.moduleBoolean &&
                      result.clippedByOverlap > 0 &&
                      ` Ahora: ${result.clippedByOverlap} recortado(s).`}
                  </>
                }
              >
                Recortar solapes (booleano)
              </Tip>
            </label>
          </>
        )}

        {family === 'image' && (
          <>
            <div className="seg">
              {(Object.keys(IMAGE_MODE_LABELS) as ImageMode[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  className={laser.imgMode === m ? 'active' : ''}
                  onClick={() => setOption('imgMode', m)}
                >
                  {IMAGE_MODE_LABELS[m]}
                </button>
              ))}
            </div>
            {(laser.imgMode === 'halftone'
              ? IMAGE_HALFTONE_UI_PARAMS
              : IMAGE_BITMAP_UI_PARAMS
            ).map(slider)}
            <ImageImporter slider={slider} />
          </>
        )}
      </section>

      {usesField && (
        <section>
          <h3>
            <Tip
              text={
                <>
                  <b>{DISTRIBUTION_LABELS.uniform}:</b> {DISTRIBUTION_HINTS.uniform}
                  <br />
                  <b>{DISTRIBUTION_LABELS.full}:</b> {DISTRIBUTION_HINTS.full}
                  <br />
                  <b>{DISTRIBUTION_LABELS.field}:</b> {DISTRIBUTION_HINTS.field}
                </>
              }
            >
              3 · Donde cambia el patron
            </Tip>
          </h3>
          <div className="seg">
            {(Object.keys(DISTRIBUTION_LABELS) as LaserDistribution[]).map((d) => (
              <button
                key={d}
                type="button"
                className={laser.distribution === d ? 'active' : ''}
                onClick={() => setOption('distribution', d)}
              >
                {DISTRIBUTION_LABELS[d]}
              </button>
            ))}
          </div>
          {laser.distribution !== 'uniform' && FIELD_LASER_UI_PARAMS.map(slider)}
          <label className="check">
            <input
              type="checkbox"
              checked={laser.imgAsField}
              onChange={() => setOption('imgAsField', !laser.imgAsField)}
            />
            Usar una imagen en vez de atractores (lo oscuro atrae)
          </label>
          {laser.imgAsField && <ImageImporter slider={slider} />}
          {usesAlign && (
            <label className="check">
              <input
                type="checkbox"
                checked={laser.alignToField}
                onChange={toggleAlign}
              />
              Orientar el patron segun los atractores
            </label>
          )}
        </section>
      )}

      {usesField && !imageField && laser.distribution !== 'uniform' ? (
        <>
          <label className="check">
            <input
              type="checkbox"
              checked={laserGuides}
              onChange={(e) => useAppStore.setState({ laserGuides: e.target.checked })}
            />
            <Tip text="Centro y cuartos de la caja de la figura. Las guias no se exportan.">
              Mostrar guias de colocacion
            </Tip>
          </label>
          <label className="check">
            <input
              type="checkbox"
              checked={laserSnapGuides}
              disabled={!laserGuides}
              onChange={(e) =>
                useAppStore.setState({ laserSnapGuides: e.target.checked })
              }
            />
            Ajustar atractores a las guias
          </label>
          <AttractorEditor
            set={attractorSet}
            planeSize={editorPlaneSize}
            hint={
              'Arrastra un punto en la vista para moverlo. Clic derecho: agrega un punto. ' +
              'Supr borra el punto seleccionado. Rueda = zoom, doble clic = encuadrar.'
            }
          />
        </>
      ) : null}

      {usesField && (
        <details className="more">
          <summary>Mas opciones: simetria y disposicion</summary>
          {usesElements && (
            <>
              <div className="seg">
                {(Object.keys(LAYOUT_LABELS) as LaserLayout[]).map((l) => (
                  <button
                    key={l}
                    type="button"
                    className={laser.layout === l ? 'active' : ''}
                    onClick={() => setOption('layout', l)}
                  >
                    {LAYOUT_LABELS[l]}
                  </button>
                ))}
              </div>
              {LAYOUT_UI_PARAMS.map(slider)}
              {laser.layout === 'grid' && GRID_OFFSET_UI_PARAMS.map(slider)}
              {laser.layout === 'grid' && (
                <>
                  <label className="check">
                    <input
                      type="checkbox"
                      checked={laser.gridFitContour ?? false}
                      onChange={() => setOption('gridFitContour', !laser.gridFitContour)}
                    />
                    <Tip text="Deforma la grilla y los trazos completos para adaptarlos al contorno exterior. Los agujeros se conservan como zonas sin corte. En modulos, usa grilla fija. Las zonas muy comprimidas pueden perder elementos para respetar la separacion.">
                      Ajustar grilla al contorno
                    </Tip>
                  </label>
                </>
              )}
              {laser.layout === 'radial' && (
                <>
                  {RADIAL_UI_PARAMS.map(slider)}
                  <label className="check">
                    <input
                      type="checkbox"
                      checked={laser.radialWarp}
                      onChange={() => setOption('radialWarp', !laser.radialWarp)}
                    />
                    Curvar los elementos a lo largo del anillo
                  </label>
                  {resetCenterButton}
                </>
              )}
            </>
          )}
          {usesCellFlip && (
            <>
              <h4>Alternancia de celdas</h4>
              <div className="seg seg-grid seg-grid-3">
                {(Object.keys(CELL_FLIP_LABELS) as CellFlip[]).map((c) => (
                  <button
                    key={c}
                    type="button"
                    className={laser.cellFlip === c ? 'active' : ''}
                    onClick={() => setOption('cellFlip', c)}
                  >
                    {CELL_FLIP_LABELS[c]}
                  </button>
                ))}
              </div>
            </>
          )}
          <h4>
            <Tip
              text={
                SYMMETRY_HINT[laser.symmetry] ||
                'Copia los atractores con espejos o giros alrededor del centro.'
              }
            >
              Simetria (copia los atractores)
            </Tip>
          </h4>
          <div className="seg seg-grid seg-grid-3">
            {(Object.keys(SYMMETRY_LABELS) as LaserSymmetry[]).map((s) => (
              <button
                key={s}
                type="button"
                className={laser.symmetry === s ? 'active' : ''}
                onClick={() => setOption('symmetry', s)}
              >
                {SYMMETRY_LABELS[s]}
              </button>
            ))}
          </div>
          {(laser.symmetry === 'rotational' || laser.symmetry === 'kaleido') &&
            slider(SYMMETRY_ORDER_PARAM)}
          {usesCenter && (
            <>
              {CENTER_UI_PARAMS.map(slider)}
              {/* en radial el boton ya esta junto a los anillos */}
              {!(usesElements && laser.layout === 'radial') && resetCenterButton}
            </>
          )}
          {laser.distribution !== 'uniform' && (
            <>
              <h4>Varios atractores juntos</h4>
              <div className="seg">
                <button
                  type="button"
                  className={laser.combine === 'max' ? 'active' : ''}
                  onClick={() => setCombine('max')}
                >
                  El mas fuerte
                </button>
                <button
                  type="button"
                  className={laser.combine === 'sum' ? 'active' : ''}
                  onClick={() => setCombine('sum')}
                >
                  Se suman
                </button>
              </div>
            </>
          )}
        </details>
      )}

      <section>
        <h3>
          <Tip
            text={
              <>
                AI = Illustrator 3, el formato que leen RDWorks y LightBurn. PDF vectorial
                a escala real, con una capa por tipo de corte. Colores: calados azul,
                cortes verde, contorno rojo (se corta al final). JPG = imagen en un solo
                color para mostrar o compartir (no para cortar), con los calados rellenos.
                Cada archivo lleva el proyecto adentro: se puede volver a abrir y editar.
              </>
            }
          >
            {usesField ? '4' : '3'} · Exportar
          </Tip>
        </h3>
        <label className="param">
          <span className="param-label">Apellido</span>
          <input
            type="text"
            className="text-input"
            value={surname}
            placeholder="Ej. Pezoa"
            maxLength={40}
            onChange={(e) => setSurname(e.target.value)}
          />
        </label>
        {specimen && (
          <ParamSlider
            param={SPECIMEN_NUMBER_PARAM}
            value={specimenNumber}
            onChange={setSpecimenNumber}
          />
        )}
        {named ? (
          <p className="hint">
            Archivo: <code>{filename}</code>
            {pending && ' · Calculando…'}
          </p>
        ) : (
          <p className="hint error">
            Escribe tu apellido para exportar: el archivo se llama
            apellido_probeta_numero.
          </p>
        )}
        <dl className="stats">
          <div>
            <dt>Calados</dt>
            <dd>{result.calados}</dd>
          </div>
          {result.cortes > 0 && (
            <div>
              <dt>Cortes</dt>
              <dd>{result.cortes}</dd>
            </div>
          )}
          <div>
            <dt>Largo de corte</dt>
            <dd>{(result.cutLengthMm / 1000).toFixed(2)} m</dd>
          </div>
          <div>
            <dt>Pieza</dt>
            <dd>
              {(result.bounds.maxX - result.bounds.minX).toFixed(0)} x{' '}
              {(result.bounds.maxZ - result.bounds.minZ).toFixed(0)} mm
            </dd>
          </div>
        </dl>
        {empty && family !== 'layers' && (
          <p className="hint error">
            Todavia no hay nada que cortar: revisa el patron o agrega atractores.
          </p>
        )}
        <label className="check">
          <input type="checkbox" checked={forClo} onChange={() => setForClo(!forClo)} />
          <Tip
            text={
              openCuts > 0
                ? `${openCuts} corte(s) de una sola linea salen como un poligono cerrado de ${cloSlotMm.toFixed(2)} mm de ancho, para poder cortarlos en CLO3D. Los que se tocan (cruces, tripodes) salen como un solo contorno. Calados y contorno no cambian.`
                : 'CLO3D solo corta poligonos cerrados. Este patron no tiene cortes de una sola linea: el archivo sale igual.'
            }
          >
            Para CLO3D: cerrar los cortes abiertos
          </Tip>
        </label>
        {forClo && (
          <>
            <ParamSlider
              param={CLO_SLOT_PARAM}
              value={cloSlotMm}
              onChange={setCloSlotMm}
            />
          </>
        )}
        {canCrop && (
          <>
            <label className="check">
              <input
                type="checkbox"
                checked={crop.enabled}
                onChange={() => setCrop({ enabled: !crop.enabled })}
              />
              <Tip text="Arrastra el recuadro punteado en la vista hasta la parte del calado que quieres probar. Los cortes que cruzan su borde se recortan al margen interior.">
                Recortar una probeta de esta pieza
              </Tip>
            </label>
            {crop.enabled && (
              <>
                <ParamSlider
                  param={CROP_W_PARAM}
                  value={crop.w}
                  onChange={(w) => setCrop({ w })}
                />
                <ParamSlider
                  param={CROP_H_PARAM}
                  value={crop.h}
                  onChange={(h) => setCrop({ h })}
                />
                <ParamSlider
                  param={CROP_MARGIN_PARAM}
                  value={crop.marginMm}
                  onChange={(marginMm) => setCrop({ marginMm })}
                />
                <button
                  type="button"
                  className="ghost"
                  onClick={() => setCrop({ cx: 0, cz: 0 })}
                >
                  Volver el recuadro al centro de la pieza
                </button>
                <p className="hint">
                  Probeta: <code>{specimenName}</code>
                </p>
                <div className="row">
                  {(['svg', 'dxf', 'ai', 'pdf'] as const).map((fmt) => (
                    <button
                      key={fmt}
                      type="button"
                      className="primary"
                      disabled={!canExport}
                      onClick={() =>
                        void forExport(cropSpecimen()).then((s) =>
                          downloadSpecimenCrop(s, fmt, specimenName),
                        )
                      }
                    >
                      Probeta {fmt.toUpperCase()}
                    </button>
                  ))}
                </div>
              </>
            )}
          </>
        )}
        {family === 'layers' ? (
          <>
            {BED_UI_PARAMS.map(slider)}
            <label className="check">
              <input
                type="checkbox"
                checked={previewBed}
                onChange={() => setPreviewBed(!previewBed)}
              />
              Ver las piezas en la cama del laser
            </label>
            {bed && bed.oversize > 0 && (
              <p className="hint error">
                {bed.oversize} pieza(s) no entran en la cama: agrandala.
              </p>
            )}
            <div className="row">
              <button
                type="button"
                className="primary"
                disabled={!bed || !canExport}
                onClick={() =>
                  bed && void forExport(bed).then((b) => downloadBedSvg(b, exportName))
                }
              >
                SVG
              </button>
              <button
                type="button"
                className="primary"
                disabled={!bed || !canExport}
                onClick={() =>
                  bed && void forExport(bed).then((b) => downloadBedDxf(b, exportName))
                }
              >
                DXF
              </button>
              <button
                type="button"
                className="primary"
                disabled={!bed || !canExport}
                onClick={() =>
                  bed && void forExport(bed).then((b) => downloadBedAi(b, exportName))
                }
              >
                AI
              </button>
              <button
                type="button"
                className="primary"
                disabled={!bed || !canExport}
                onClick={() =>
                  bed && void forExport(bed).then((b) => downloadBedPdf(b, exportName))
                }
              >
                PDF
              </button>
            </div>
            <div className="row">
              {(['white', 'black'] as const).map((bg) => (
                <button
                  key={bg}
                  type="button"
                  className="primary"
                  disabled={!bed || !canExport}
                  onClick={() =>
                    bed &&
                    void forExport(bed).then((b) => downloadBedJpg(b, exportName, bg))
                  }
                >
                  {JPG_LABELS[bg]}
                </button>
              ))}
            </div>
          </>
        ) : (
          <div className="row">
            <button
              type="button"
              className="primary"
              disabled={!canExport}
              onClick={() =>
                void forExport(result).then((r) => downloadLaserSvg(r, exportName, pad))
              }
            >
              SVG
            </button>
            <button
              type="button"
              className="primary"
              disabled={!canExport}
              onClick={() =>
                void forExport(result).then((r) => downloadLaserDxf(r, exportName))
              }
            >
              DXF
            </button>
            <button
              type="button"
              className="primary"
              disabled={!canExport}
              onClick={() =>
                void forExport(result).then((r) => downloadLaserAi(r, exportName, pad))
              }
            >
              AI
            </button>
            <button
              type="button"
              className="primary"
              disabled={!canExport}
              onClick={() =>
                void forExport(result).then((r) => downloadLaserPdf(r, exportName, pad))
              }
            >
              PDF
            </button>
          </div>
        )}
        {family !== 'layers' && (
          <div className="row">
            {(['white', 'black'] as const).map((bg) => (
              <button
                key={bg}
                type="button"
                className="primary"
                disabled={!canExport}
                onClick={() =>
                  void forExport(result).then((r) =>
                    downloadLaserJpg(r, exportName, pad, bg),
                  )
                }
              >
                {JPG_LABELS[bg]}
              </button>
            ))}
          </div>
        )}
        <div className="row">
          <button
            type="button"
            className="primary"
            disabled={!canExport || zipBusy || (family === 'layers' && !bed)}
            onClick={() => void packZip()}
          >
            {zipBusy
              ? 'Empaquetando…'
              : cropOn
                ? 'Empaquetar todo + probeta (ZIP)'
                : 'Empaquetar todo (ZIP)'}
          </button>
        </div>
        <details className="more nested">
          <summary>Detalle tecnico</summary>
          <dl className="stats">
            <div>
              <dt>Area calada</dt>
              <dd>{(result.openRatio * 100).toFixed(1)} %</dd>
            </div>
            <div>
              <dt>Descartados por margen</dt>
              <dd>{result.rejectedByEdge}</dd>
            </div>
            <div>
              <dt>Descartados por puente</dt>
              <dd>{result.rejectedByBridge}</dd>
            </div>
            <div>
              <dt>Recortados al puente</dt>
              <dd>{result.limitedByBridge}</dd>
            </div>
            <div>
              <dt>Menores a {MIN_FEATURE_MM} mm</dt>
              <dd>{result.skippedBySize}</dd>
            </div>
          </dl>
        </details>
      </section>

      {family === 'hinge' && (
        <details className="more">
          <summary>
            <Tip
              text={`Tarjetas de 60 x 90 mm para comparar en el material: el patron actual con separaciones de ${SWATCH_SPACINGS_MM[0]} a ${SWATCH_SPACINGS_MM[SWATCH_SPACINGS_MM.length - 1]} mm, o todos los patrones.`}
            >
              Muestrario de bisagras
            </Tip>
          </summary>
          <div className="row">
            <button type="button" onClick={() => downloadSwatch('spacing')}>
              Separaciones
            </button>
            <button type="button" onClick={() => downloadSwatch('patterns')}>
              Todos los patrones
            </button>
          </div>
        </details>
      )}
    </div>
  )
}

/** Miniatura del elemento de cada patron (como los iconos de la muestra). */
function HingeIcon({ pattern }: { pattern: HingePattern }) {
  const kind = hingeLatticeKind(pattern)
  const shapes: Shape[] =
    kind === 'square'
      ? meanderElement(14, 0, 2.4)
      : kind === 'triangle'
        ? trianglesElement(15, true, 0, 2.2, 2.2)
        : hingeRowElement(pattern, 26, 6, 1)
  const d = shapes
    .map(
      (s) =>
        s.points
          .map(([x, z], i) => `${i ? 'L' : 'M'}${x.toFixed(2)} ${z.toFixed(2)}`)
          .join('') + (s.closed ? 'Z' : ''),
    )
    .join('')
  const box = kind === 'brick' ? '-15 -5 30 10' : '-8 -8 16 16'
  return (
    <svg className="hinge-icon" viewBox={box} aria-hidden="true">
      <path d={d} />
    </svg>
  )
}

/**
 * Carga de imagen (familia imagen o imagen como campo): archivo, miniatura y
 * los ajustes de tono y encuadre compartidos por ambos usos.
 */
function ImageImporter({ slider }: { slider: (p: LaserParam) => ReactNode }) {
  const image = useAppStore((s) => s.laserImage)
  const setImage = useAppStore((s) => s.setLaserImage)
  const laser = useAppStore((s) => s.laser)
  const setOption = useAppStore((s) => s.setLaserOption)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const inputId = useId()

  const handleFile = async (file: File) => {
    setBusy(true)
    setError(null)
    try {
      setImage(await importImageFile(file))
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo leer la imagen.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="image-importer">
      <label htmlFor={inputId} className="file-drop">
        {busy
          ? 'Leyendo…'
          : image
            ? `Cambiar imagen (${image.fileName})`
            : '+ Cargar imagen (PNG, JPG, WebP, SVG)'}
      </label>
      <input
        id={inputId}
        type="file"
        accept="image/*"
        style={{ display: 'none' }}
        onChange={(e) => {
          const file = e.target.files?.[0]
          e.target.value = '' // permite re-subir el mismo archivo
          if (file) void handleFile(file)
        }}
      />
      {error && <p className="hint error">{error}</p>}
      {image ? (
        <>
          <img
            className="image-thumb"
            src={image.previewUrl}
            alt=""
            style={laser.imgInvert ? { filter: 'invert(1)' } : undefined}
          />
          {IMAGE_TONE_UI_PARAMS.map(slider)}
          <label className="check">
            <input
              type="checkbox"
              checked={laser.imgInvert}
              onChange={() => setOption('imgInvert', !laser.imgInvert)}
            />
            Invertir (calar lo claro)
          </label>
          {IMAGE_PLACE_UI_PARAMS.map(slider)}
          <button type="button" className="ghost" onClick={() => setImage(null)}>
            Quitar imagen
          </button>
        </>
      ) : (
        <p className="hint">Sin imagen cargada no se genera ningun calado.</p>
      )}
    </div>
  )
}
