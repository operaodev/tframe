import { describe, expect, it } from 'vitest'
import {
  isSparkleCell,
  sparkleDelaySeconds,
  sparkleGlyphIndex,
  sparklePeriod,
} from '@/lib/ascii/sparkle'

describe('sparkle schedule', () => {
  it('never sparkles at zero intensity', () => {
    for (let index = 0; index < 100; index += 1) {
      expect(isSparkleCell(index, 0, 0, 7)).toBe(false)
    }
  })

  it('is deterministic for the same tick and seed', () => {
    for (let index = 0; index < 50; index += 1) {
      expect(isSparkleCell(index, 12, 0.05, 7)).toBe(isSparkleCell(index, 12, 0.05, 7))
    }
  })

  it('activates a reasonable fraction of cells', () => {
    let active = 0
    const total = 10000
    for (let index = 0; index < total; index += 1) {
      if (isSparkleCell(index, 0, 0.035, 7)) active += 1
    }
    const ratio = active / total
    expect(ratio).toBeGreaterThan(0.01)
    expect(ratio).toBeLessThan(0.15)
    expect(sparklePeriod(0.035)).toBeGreaterThan(2)
  })

  it('selects glyph indexes inside the charset', () => {
    for (let index = 0; index < 100; index += 1) {
      const glyph = sparkleGlyphIndex(index, index, 7, 40)
      expect(glyph).toBeGreaterThanOrEqual(0)
      expect(glyph).toBeLessThan(40)
    }
  })

  it('returns stable animation delays', () => {
    expect(sparkleDelaySeconds(4, 7)).toBe(sparkleDelaySeconds(4, 7))
    expect(sparkleDelaySeconds(4, 7)).toBeGreaterThanOrEqual(0)
    expect(sparkleDelaySeconds(4, 7)).toBeLessThan(2.4)
  })
})
