import { describe, expect, it } from 'vitest'
import { crc32, createZip } from '../zip'

describe('createZip', () => {
  const enc = new TextEncoder()
  const files = [
    { name: 'a.svg', data: enc.encode('<svg/>') },
    { name: 'probeta ñ.dxf', data: enc.encode('0\nEOF\n') },
  ]
  const zip = createZip(files, new Date(2026, 11, 2, 12, 0, 0))
  const view = new DataView(zip.buffer, zip.byteOffset, zip.byteLength)

  it('crc32 conocido', () => {
    expect(crc32(enc.encode('123456789'))).toBe(0xcbf43926)
  })

  it('cabeceras locales, directorio central y fin con la cantidad de archivos', () => {
    expect(view.getUint32(0, true)).toBe(0x04034b50)
    const end = zip.length - 22
    expect(view.getUint32(end, true)).toBe(0x06054b50)
    expect(view.getUint16(end + 10, true)).toBe(2)
    const cdOffset = view.getUint32(end + 16, true)
    expect(view.getUint32(cdOffset, true)).toBe(0x02014b50)
  })

  it('los datos se guardan tal cual, con su crc', () => {
    const nameLen = view.getUint16(26, true)
    const size = view.getUint32(18, true)
    const data = zip.subarray(30 + nameLen, 30 + nameLen + size)
    expect(new TextDecoder().decode(data)).toBe('<svg/>')
    expect(view.getUint32(14, true)).toBe(crc32(files[0].data))
  })
})
