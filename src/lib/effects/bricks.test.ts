import { describe, expect, it } from 'vitest'
import { brickRows, buildBrickPositions } from '@/lib/effects/bricks'

describe('brick layout', () => {
  it('keeps a 2:1 brick ratio for the given canvas', () => {
    expect(brickRows(64, 1600, 900)).toBe(72)
  })

  it('offsets every other row by half a brick', () => {
    const positions = buildBrickPositions(4, 2, true)
    const firstRow = positions.filter((brick) => brick.row === 0)
    const secondRow = positions.filter((brick) => brick.row === 1)

    expect(firstRow.map((brick) => brick.x)).toEqual([0, 1, 2, 3])
    expect(secondRow.map((brick) => brick.x)).toEqual([-0.5, 0.5, 1.5, 2.5, 3.5])
  })

  it('aligns the rows when the offset is disabled', () => {
    const positions = buildBrickPositions(3, 2, false)

    expect(positions.map((brick) => brick.x)).toEqual([0, 1, 2, 0, 1, 2])
  })
})
