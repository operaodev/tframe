import { describe, expect, it } from 'vitest'
import { createId, hashCell, mulberry32, randomSeed } from '@/lib/random'

describe('random helpers', () => {
  it('is deterministic with the same seed', () => {
    const first = Array.from({ length: 8 }, mulberry32(42))
    const second = Array.from({ length: 8 }, mulberry32(42))
    expect(first).toEqual(second)
    expect(first.every((value) => value >= 0 && value < 1)).toBe(true)
  })

  it('produces cell hashes in range and independent salts', () => {
    const values = new Set<number>()
    for (let index = 0; index < 500; index += 1) {
      const value = hashCell(index, 12345, 7)
      expect(value).toBeGreaterThanOrEqual(0)
      expect(value).toBeLessThan(1)
      values.add(value)
    }
    expect(values.size).toBeGreaterThan(400)
    expect(hashCell(10, 99, 1)).not.toBe(hashCell(10, 99, 2))
  })

  it('creates unique ids', () => {
    const ids = new Set(Array.from({ length: 100 }, () => createId('pane')))
    expect(ids.size).toBe(100)
  })

  it('creates unsigned random seeds', () => {
    expect(randomSeed()).toBeGreaterThanOrEqual(0)
    expect(randomSeed()).toBeLessThanOrEqual(0xffffffff)
  })
})
