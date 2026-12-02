import { describe, expect, it } from 'vitest'
import { snapToParam } from '../params'

describe('snapToParam (valor escrito a mano en un slider)', () => {
  it('se queda dentro del rango', () => {
    expect(snapToParam(250, 0, 100, 1)).toBe(100)
    expect(snapToParam(-5, 0, 100, 1)).toBe(0)
  })

  it('se ajusta al paso: un conteo no queda con decimales', () => {
    expect(snapToParam(6.4, 3, 24, 1)).toBe(6)
    expect(snapToParam(0.37, 0.1, 2, 0.05)).toBe(0.35)
  })

  it('el paso se cuenta desde el minimo', () => {
    expect(snapToParam(4.2, 0.5, 10, 1)).toBe(4.5)
  })
})
