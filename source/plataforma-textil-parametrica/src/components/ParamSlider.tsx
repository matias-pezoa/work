/** Slider generico a partir de un descriptor NumberParam, con el valor editable a mano. */
import { useState, type ReactNode } from 'react'
import { Tip } from './Tip'
import { snapToParam, type NumberParam } from '../utils/params'

interface ParamSliderProps {
  param: NumberParam
  value: number
  onChange: (value: number) => void
  /** Descripcion desplegable al pasar el mouse por el nombre. */
  tip?: ReactNode
}

export function ParamSlider({ param, value, onChange, tip }: ParamSliderProps) {
  return (
    <label className="param">
      <span className="param-label">
        <Tip text={tip}>{param.label}</Tip>
        <span className="param-value">
          <NumberField
            value={value}
            min={param.min}
            max={param.max}
            step={param.step}
            label={param.label}
            onChange={onChange}
          />
          {param.unit !== '-' ? ` ${param.unit}` : ''}
        </span>
      </span>
      <input
        type="range"
        min={param.min}
        max={param.max}
        step={param.step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </label>
  )
}

/**
 * Valor del slider que tambien se puede escribir. Se aplica con Enter o al
 * salir del campo (Escape cancela); acepta coma decimal y se ajusta al rango
 * y al paso del parametro (un conteo no queda con decimales).
 */
export function NumberField({
  value,
  min,
  max,
  step,
  label,
  onChange,
}: {
  value: number
  min: number
  max: number
  step: number
  label: string
  onChange: (value: number) => void
}) {
  // texto mientras se escribe; null = muestra el valor actual.
  const [draft, setDraft] = useState<string | null>(null)
  const commit = () => {
    if (draft === null) return
    const v = Number(draft.trim().replace(',', '.'))
    setDraft(null)
    if (draft.trim() === '' || !Number.isFinite(v)) return
    onChange(snapToParam(v, min, max, step))
  }
  return (
    <input
      type="text"
      inputMode="decimal"
      className="param-number"
      aria-label={label}
      value={draft ?? formatValue(value)}
      size={Math.max(3, formatValue(max).length)}
      onChange={(e) => setDraft(e.target.value)}
      onFocus={(e) => e.currentTarget.select()}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === 'Enter') {
          commit()
          e.currentTarget.blur()
        } else if (e.key === 'Escape') {
          setDraft(null)
          e.currentTarget.blur()
        }
      }}
    />
  )
}

function formatValue(v: number): string {
  if (Number.isInteger(v)) return String(v)
  return v.toFixed(2)
}
