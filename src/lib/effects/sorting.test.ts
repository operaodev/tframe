import { describe, expect, it } from 'vitest'
import { applyPixelSort } from '@/lib/effects/sorting'

function pixels(values: number[]): Uint8ClampedArray {
  const data = new Uint8ClampedArray(values.length * 4)
  values.forEach((value, index) => {
    data[index * 4] = value
    data[index * 4 + 1] = value
    data[index * 4 + 2] = value
    data[index * 4 + 3] = 255
  })
  return data
}

const OPTIONS = {
  direction: 'horizontal' as const,
  threshold: 0,
  length: 1,
  bands: 1,
  displacement: 0,
  chroma: 0,
}

describe('pixel sorting', () => {
  it('sorts a full row by luminance', () => {
    const data = pixels([200, 30, 120, 10])

    applyPixelSort(data, 4, 1, OPTIONS, 1, 0)

    expect([data[0], data[4], data[8], data[12]]).toEqual([10, 30, 120, 200])
  })

  it('sorts each column when the direction is vertical', () => {
    const data = pixels([200, 10, 30, 220])

    applyPixelSort(data, 2, 2, { ...OPTIONS, direction: 'vertical' }, 1, 0)

    expect(data[0]).toBe(30)
    expect(data[8]).toBe(200)
    expect(data[4]).toBe(10)
    expect(data[12]).toBe(220)
  })

  it('respects the luminance threshold', () => {
    const data = pixels([10, 200, 20, 210])

    applyPixelSort(data, 4, 1, { ...OPTIONS, threshold: 0.5 }, 1, 0)

    expect([data[0], data[4], data[8], data[12]]).toEqual([10, 200, 20, 210])
  })
})
