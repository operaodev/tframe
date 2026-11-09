import { describe, expect, it } from 'vitest'
import { createDefaultEffect } from '@/lib/ascii/presets'
import {
  COLOR_LEVELS,
  adjustLuminance,
  colorLevels,
  computeGridSpec,
} from '@/lib/ascii/grid'

describe('ascii grid helpers', () => {
  it('applies brightness, contrast and inversion', () => {
    expect(adjustLuminance(0.5, 1, 1, false)).toBeCloseTo(0.5)
    expect(adjustLuminance(0.5, 2, 1, false)).toBeCloseTo(1)
    expect(adjustLuminance(0.2, 1, 1, true)).toBeCloseTo(0.8)
    expect(adjustLuminance(-1, 1, 1, false)).toBe(0)
    expect(adjustLuminance(2, 1, 1, false)).toBe(1)
  })

  it('builds a readable grid spec from a pane size', () => {
    const effect = createDefaultEffect('A', 'matrix-green', 1)
    const spec = computeGridSpec(effect, 800, 450)
    expect(spec.cols).toBe(effect.columns)
    expect(spec.rows).toBeGreaterThan(5)
    expect(spec.cellW).toBeGreaterThan(0)
    expect(spec.cellH).toBeGreaterThan(0)
    expect(spec.fontSize).toBeGreaterThan(1)
  })

  it('generates sixteen color levels', () => {
    const effect = createDefaultEffect('A', 'matrix-green', 1)
    const levels = colorLevels(effect)
    expect(levels).toHaveLength(COLOR_LEVELS)
    expect(levels[0]).toMatch(/^rgba\(/)
    expect(levels[COLOR_LEVELS - 1]).toMatch(/^rgba\(/)
    expect(levels[0]).not.toBe(levels[COLOR_LEVELS - 1])
  })
})
