/** Panel del modo Ondas: peine de costillas independientes (contour) desde un plano. */
import * as THREE from 'three'
import { useAppStore } from '../state/store'
import type { WaveNumericKey } from '../state/store'
import { ParamSlider } from './ParamSlider'
import { Tip } from './Tip'
import { AttractorEditor } from './AttractorEditor'
import { useAttractorSet } from '../state/attractorSets'
import { BaseShapeImporter } from './BaseShapeImporter'
import {
  WAVE_UI_PARAMS,
  MIN_RIB_THICKNESS_MM,
  MIN_SPACING_MM,
  MIN_WAVELENGTH_MM,
} from '../geometry/waveField'
import { CURVE_RIBS_LABELS } from '../geometry/waveField'
import type { CurveRibs, WaveFieldResult } from '../geometry/waveField'
import { downloadStl } from '../io/exportSTL'
import { mmToThree, threeToMm } from '../utils/units'

interface WaveFieldPanelProps {
  result: WaveFieldResult
}

export function WaveFieldPanel({ result }: WaveFieldPanelProps) {
  const wave = useAppStore((s) => s.wave)
  const setWaveParam = useAppStore((s) => s.setWaveParam)
  const setWaveCombine = useAppStore((s) => s.setWaveCombine)
  const setWaveCurveRibs = useAppStore((s) => s.setWaveCurveRibs)

  const attractorSet = useAttractorSet('wave')
  const baseShape = useAppStore((s) => s.baseShape)

  const set = (key: WaveNumericKey) => (v: number) => setWaveParam(key, v)
  const editorPlaneSize = baseShape ? mmToThree(baseShape.widthMm) : wave.planeSize

  const sizeMm = result.bounds.isEmpty()
    ? [0, 0, 0]
    : new THREE.Vector3()
        .subVectors(result.bounds.max, result.bounds.min)
        .toArray()
        .map(threeToMm)

  return (
    <div className="panel">
      <section>
        <h3>
          <Tip
            text={
              <>
                Cada costilla es una pieza solida INDEPENDIENTE (un corte/contour, no un
                calado CNC): nace en y = 0 y no hay ninguna plancha de base que las una —
                la base es la tela que ya esta puesta en la cama de impresion. Las
                costillas siguen la direccion de los atractores (lineas de flujo), pero
                dos costillas nunca se acercan a menos de su espesor + aire: si convergen,
                una se corta ahi. Espesor de costilla minimo {MIN_RIB_THICKNESS_MM}mm (se
                recorta si no entra en la separacion pedida, se avisa abajo); separacion
                minima entre ejes {MIN_SPACING_MM}mm; longitud de onda minima{' '}
                {MIN_WAVELENGTH_MM}mm. Al no tener voladizo real (son paredes casi
                verticales, el perfil solo sube y baja dentro de la pared) no hace falta
                recortar la amplitud por angulo — el riesgo en este modo es la esbeltez
                (costillas muy altas y finas pueden vibrar o desprenderse), reportada
                abajo. Con "Altura minima (valle)" en 0, las zonas sin influencia de
                ningun atractor quedan directamente vacias (sin material) en vez de
                mostrar una costilla plana.
              </>
            }
          >
            Factibilidad de impresion (FDM)
          </Tip>
        </h3>
      </section>

      <BaseShapeImporter />

      <section>
        <h3>
          <Tip
            text={
              baseShape
                ? `Usando la base importada (${baseShape.widthMm.toFixed(0)} x ${baseShape.heightMm.toFixed(0)} mm) en vez del panel cuadrado.`
                : undefined
            }
          >
            Panel y ondas
          </Tip>
        </h3>
        {WAVE_UI_PARAMS.filter((p) => !baseShape || p.key !== 'planeSize').map((p) => (
          <ParamSlider
            key={p.key}
            param={p}
            value={wave[p.key as WaveNumericKey] as number}
            onChange={set(p.key as WaveNumericKey)}
            tip={
              p.key === 'facetsPerWave'
                ? 'Baja (2-4) da un perfil angular, de segmentos rectos bien marcados; alta (12+) da una curva suave por costilla.'
                : undefined
            }
          />
        ))}
        <div className="seg">
          <button
            type="button"
            className={wave.combine === 'max' ? 'active' : ''}
            onClick={() => setWaveCombine('max')}
          >
            Campo: maximo
          </button>
          <button
            type="button"
            className={wave.combine === 'sum' ? 'active' : ''}
            onClick={() => setWaveCombine('sum')}
          >
            Campo: suma
          </button>
        </div>
        <label className="param-label">Costillas frente a las curvas</label>
        <div className="seg">
          {(Object.keys(CURVE_RIBS_LABELS) as CurveRibs[]).map((k) => (
            <button
              key={k}
              type="button"
              className={wave.curveRibs === k ? 'active' : ''}
              onClick={() => setWaveCurveRibs(k)}
            >
              {CURVE_RIBS_LABELS[k]}
            </button>
          ))}
        </div>
      </section>

      <AttractorEditor
        set={attractorSet}
        planeSize={editorPlaneSize}
        waveControls
        hint={
          'Clic en un punto para seleccionarlo; el gizmo lo mueve o, con la tecla R, lo ' +
          'rota (la barra marca su direccion: las costillas cercanas corren por ahi). ' +
          'Las costillas tambien corren a lo largo de las curvas. Clic derecho en el ' +
          'plano: agrega un punto a la curva seleccionada, o un atractor nuevo. Supr ' +
          'borra el punto seleccionado.'
        }
      />

      <section>
        <h3>Exportar</h3>
        <dl className="stats">
          <div>
            <dt>Espesor de costilla aplicado</dt>
            <dd>
              {result.appliedRibThicknessMm.toFixed(2)} mm
              {result.thicknessLimited ? ' (recortado)' : ''}
            </dd>
          </div>
          <div>
            <dt>Distancia minima entre ejes</dt>
            <dd>{result.minRibDistanceMm.toFixed(2)} mm</dd>
          </div>
          <div>
            <dt>Costillas</dt>
            <dd>
              {result.ribCount}
              {result.segmentCount !== result.ribCount
                ? ` (${result.segmentCount} piezas: algunas partidas o vacias por el contorno o la altura minima)`
                : ''}
            </dd>
          </div>
          <div>
            <dt>Altura maxima</dt>
            <dd>
              {result.maxHeightMm.toFixed(1)} mm — esbeltez{' '}
              {result.maxAspectRatio.toFixed(1)}:1
              {result.maxAspectRatio > 15 ? ' (alta, cuidado al imprimir)' : ''}
            </dd>
          </div>
          <div>
            <dt>Triangulos</dt>
            <dd>{result.triangleCount.toLocaleString()}</dd>
          </div>
          <div>
            <dt>Dimensiones</dt>
            <dd>{sizeMm.map((n) => n.toFixed(0)).join(' x ')} mm</dd>
          </div>
        </dl>
        <button
          type="button"
          className="primary"
          onClick={() => downloadStl(result.geometry, { filename: 'panel-de-ondas' })}
        >
          Descargar STL (mm)
        </button>
      </section>
    </div>
  )
}
