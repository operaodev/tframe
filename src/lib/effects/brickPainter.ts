import type { Rgb } from '@/lib/ascii/color'
import { DEFAULT_BRICK_PARAMS } from '@/lib/ascii/presets'
import { hashCell } from '@/lib/random'
import type { BrickShape, TerminalEffect } from '@/lib/types'
import { buildBrickPositions, shapeRows, shapeUsesOffset } from '@/lib/effects/bricks'

export type BrickCtx2D = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D

export interface BrickPaintConfig {
  width: number
  height: number
  cols: number
  rows: number
  shape: BrickShape
  gap: number
  bevel: number
  variation: number
  radius: number
  offset: boolean
  animateSeed: boolean
  motion: number
  seed: number
  bg: string
  glow: number
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value))
}

function rgbString(color: Rgb): string {
  return `rgb(${Math.round(color.r)}, ${Math.round(color.g)}, ${Math.round(color.b)})`
}

function shiftColor(color: Rgb, delta: number): Rgb {
  return {
    r: clamp(color.r + delta, 0, 255),
    g: clamp(color.g + delta, 0, 255),
    b: clamp(color.b + delta, 0, 255),
  }
}

function createShapePath(
  shape: BrickShape,
  width: number,
  height: number,
  radius: number,
): Path2D {
  const path = new Path2D()

  if (shape === 'circle') {
    path.ellipse(
      width / 2,
      height / 2,
      Math.max(0.5, width / 2),
      Math.max(0.5, height / 2),
      0,
      0,
      Math.PI * 2,
    )
    path.closePath()
    return path
  }

  if (shape === 'octagon') {
    const cut = Math.min(width, height) * 0.29
    path.moveTo(cut, 0)
    path.lineTo(width - cut, 0)
    path.lineTo(width, cut)
    path.lineTo(width, height - cut)
    path.lineTo(width - cut, height)
    path.lineTo(cut, height)
    path.lineTo(0, height - cut)
    path.lineTo(0, cut)
    path.closePath()
    return path
  }

  if (shape === 'hexagon') {
    const cx = width / 2
    const cy = height / 2
    const rx = Math.max(0.5, width / 2)
    const ry = Math.max(0.5, height / 2)
    for (let index = 0; index < 6; index += 1) {
      const angle = (Math.PI / 3) * index
      const px = cx + rx * Math.cos(angle)
      const py = cy + ry * Math.sin(angle)
      if (index === 0) path.moveTo(px, py)
      else path.lineTo(px, py)
    }
    path.closePath()
    return path
  }

  const r = Math.max(0, Math.min(radius, Math.min(width, height) / 2))
  path.moveTo(r, 0)
  path.lineTo(width - r, 0)
  path.quadraticCurveTo(width, 0, width, r)
  path.lineTo(width, height - r)
  path.quadraticCurveTo(width, height, width - r, height)
  path.lineTo(r, height)
  path.quadraticCurveTo(0, height, 0, height - r)
  path.lineTo(0, r)
  path.quadraticCurveTo(0, 0, r, 0)
  path.closePath()
  return path
}

export function brickPaintConfig(
  effect: TerminalEffect,
  width: number,
  height: number,
): BrickPaintConfig {
  const cols = Math.max(12, Math.min(200, Math.round(effect.columns)))
  const params = { ...DEFAULT_BRICK_PARAMS, ...effect.params }
  const shape: BrickShape = params.shape ?? 'brick'
  const offset =
    shape === 'hexagon' ? true : shapeUsesOffset(shape) ? params.offset !== false : false

  return {
    width,
    height,
    cols,
    rows: shapeRows(cols, width, height, shape),
    shape,
    gap: clamp(params.gap, 0, 0.42),
    bevel: clamp(params.bevel, 0, 1),
    variation: clamp(params.variation, 0, 1),
    radius: clamp(params.radius, 0, 0.5),
    offset,
    animateSeed: params.animateSeed === true,
    motion: clamp(params.motion, 0, 1),
    seed: effect.seed,
    bg: effect.bg,
    glow: effect.glow,
  }
}

/**
 * Paints the full brick layer. Geometry and the bevel gradient are built once;
 * each brick is only translated and filled, which keeps animated rebuilds cheap.
 */
export function paintBrickLayer(
  ctx: BrickCtx2D,
  config: BrickPaintConfig,
  sample: Uint8ClampedArray | null,
  animated: boolean,
): void {
  const { width, height, cols, rows, shape } = config
  const cellW = width / cols
  const cellH = height / rows
  const gap = config.gap * cellW
  const radius = config.radius * Math.min(cellW, cellH)
  const bevel = config.bevel
  const variation = config.variation
  const motion = config.motion

  const brickWidth = cellW - gap
  const brickHeight = cellH - gap
  if (brickWidth <= 0.5 || brickHeight <= 0.5) return

  const path = createShapePath(shape, brickWidth, brickHeight, radius)
  const bevelGradient = ctx.createLinearGradient(0, 0, brickWidth, brickHeight)
  bevelGradient.addColorStop(0, 'rgba(255, 255, 255, 0.52)')
  bevelGradient.addColorStop(0.55, 'rgba(255, 255, 255, 0)')
  bevelGradient.addColorStop(1, 'rgba(0, 0, 0, 0.48)')

  ctx.clearRect(0, 0, width, height)
  ctx.fillStyle = config.bg
  ctx.fillRect(0, 0, width, height)

  const positions = buildBrickPositions(cols, rows, config.offset)
  for (const position of positions) {
    if (!sample) continue

    const sampleX = clamp(Math.floor(((position.x + 0.5) / cols) * cols), 0, cols - 1)
    const sampleY = clamp(position.row, 0, rows - 1)
    const sampleOffset = (sampleY * cols + sampleX) * 4
    const cellIndex = position.row * (cols + 1) + Math.round(position.x * 2)
    const jitter =
      (hashCell(cellIndex, config.seed, 501) - 0.5) * variation * 70 +
      (animated ? (hashCell(cellIndex, config.seed, 502) - 0.5) * motion * 85 : 0)

    const base: Rgb = {
      r: sample[sampleOffset] + jitter,
      g: sample[sampleOffset + 1] + jitter,
      b: sample[sampleOffset + 2] + jitter,
    }

    const bx = position.x * cellW + gap / 2
    const by = position.y * cellH + gap / 2

    if (bevel > 0) {
      const depth = Math.min(brickWidth, brickHeight) * 0.16 * bevel
      ctx.save()
      ctx.translate(bx + depth * 0.35, by + depth)
      ctx.fillStyle = rgbString(shiftColor(base, -45 * bevel))
      ctx.fill(path)
      ctx.restore()
    }

    ctx.save()
    ctx.translate(bx, by)
    ctx.fillStyle = rgbString(base)
    ctx.fill(path)
    if (bevel > 0) {
      ctx.globalAlpha = bevel * 0.9
      ctx.fillStyle = bevelGradient
      ctx.fill(path)
    }
    ctx.restore()
  }
}
