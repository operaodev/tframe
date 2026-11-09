import type { BrickShape } from '@/lib/types'

export interface BrickPosition {
  row: number
  x: number
  y: number
  width: number
  height: number
}

/**
 * Distribución de ladrillos en unidades de rejilla. `x` puede ser fraccionario
 * y negativo en filas desplazadas para recortar los medios ladrillos.
 */
export function buildBrickPositions(
  cols: number,
  rows: number,
  offset: boolean,
): BrickPosition[] {
  const safeCols = Math.max(1, Math.round(cols))
  const safeRows = Math.max(1, Math.round(rows))
  const positions: BrickPosition[] = []

  for (let row = 0; row < safeRows; row += 1) {
    const shift = offset && row % 2 === 1 ? 0.5 : 0
    for (let col = 0; col <= safeCols; col += 1) {
      const x = col - shift
      if (x + 1 <= 0 || x >= safeCols) continue
      positions.push({ row, x, y: row, width: 1, height: 1 })
    }
  }

  return positions
}

export interface BrickPalette {
  gap: number
  bevel: number
  variation: number
  radius: number
  offset: boolean
}

export const BRICK_ASPECT = 2

export function brickRows(cols: number, width: number, height: number): number {
  return Math.max(
    1,
    Math.round(((cols * Math.max(1, height)) / Math.max(1, width)) * BRICK_ASPECT),
  )
}

/** Número de filas para cada silueta. Los hexágonos empaquetan algo más denso. */
export function shapeRows(
  cols: number,
  width: number,
  height: number,
  shape: BrickShape,
): number {
  if (shape === 'brick') return brickRows(cols, width, height)
  const squareRows = Math.max(
    1,
    Math.round((cols * Math.max(1, height)) / Math.max(1, width)),
  )
  if (shape === 'hexagon') return Math.max(1, Math.round(squareRows * 0.92))
  return squareRows
}

export function shapeUsesOffset(shape: BrickShape): boolean {
  return shape === 'brick' || shape === 'hexagon'
}
