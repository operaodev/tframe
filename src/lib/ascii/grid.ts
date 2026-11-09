import { hashCell } from '@/lib/random'
import type { PaneRect, TerminalEffect } from '@/lib/types'
import { getCharset } from '@/lib/ascii/presets'
import { mixHex, rgba } from '@/lib/ascii/color'

export const CELL_ASPECT = 1.85
export const FONT_STACK =
  '"JetBrains Mono", "DotGothic16", "MS Gothic", "Yu Gothic", "Noto Sans JP", monospace'
export const FONT_WEIGHT = 500
export const COLOR_LEVELS = 16

export interface GridSpec {
  cols: number
  rows: number
  cellW: number
  cellH: number
  fontSize: number
}

export interface GridCell {
  char: string
  color: string
  level: number
  lum: number
}

export interface GridData {
  spec: GridSpec
  cells: GridCell[]
  chars: string[]
  colorLevels: string[]
}

export interface GridInput {
  image: CanvasImageSource
  imageWidth: number
  imageHeight: number
  region: PaneRect
  effect: TerminalEffect
  paneWidth: number
  paneHeight: number
}

export function adjustLuminance(
  raw: number,
  brightness: number,
  contrast: number,
  invert: boolean,
): number {
  let value = (raw - 0.5) * contrast + 0.5
  value *= brightness
  if (invert) value = 1 - value
  return Math.max(0, Math.min(1, value))
}

export function computeGridSpec(
  effect: TerminalEffect,
  paneWidth: number,
  paneHeight: number,
): GridSpec {
  const safeWidth = Math.max(1, paneWidth)
  const safeHeight = Math.max(1, paneHeight)
  const cols = Math.max(8, Math.min(240, Math.round(effect.columns)))
  const rows = Math.max(1, Math.round((cols * safeHeight) / safeWidth / CELL_ASPECT))
  const cellW = safeWidth / cols
  const cellH = safeHeight / rows
  const fontSize = Math.max(1, Math.min(cellW / 0.62, cellH * 0.94) * 0.98)
  return { cols, rows, cellW, cellH, fontSize }
}

export function colorLevels(effect: TerminalEffect): string[] {
  return Array.from({ length: COLOR_LEVELS }, (_, level) => {
    const amount = level / (COLOR_LEVELS - 1)
    const alpha = 0.1 + 0.9 * Math.pow(amount, 1.35)
    const color = mixHex(effect.fg, effect.accent, Math.max(0, amount - 0.5) * 1.15)
    return rgba(color, alpha)
  })
}

export function buildGrid(input: GridInput): GridData {
  const { image, imageWidth, imageHeight, region, effect, paneWidth, paneHeight } = input
  const spec = computeGridSpec(effect, paneWidth, paneHeight)
  const chars = getCharset(effect)
  const levels = colorLevels(effect)
  const cells: GridCell[] = new Array(spec.cols * spec.rows)

  const sample = document.createElement('canvas')
  sample.width = spec.cols
  sample.height = spec.rows
  const sampleCtx = sample.getContext('2d', { willReadFrequently: true })
  if (!sampleCtx) {
    return {
      spec,
      chars,
      colorLevels: levels,
      cells: Array.from({ length: spec.cols * spec.rows }, () => ({
        char: ' ',
        color: levels[0],
        level: 0,
        lum: 0,
      })),
    }
  }

  sampleCtx.imageSmoothingEnabled = true
  sampleCtx.imageSmoothingQuality = 'high'
  sampleCtx.clearRect(0, 0, spec.cols, spec.rows)
  sampleCtx.drawImage(
    image,
    region.x * imageWidth,
    region.y * imageHeight,
    Math.max(1, region.w * imageWidth),
    Math.max(1, region.h * imageHeight),
    0,
    0,
    spec.cols,
    spec.rows,
  )

  const pixels = sampleCtx.getImageData(0, 0, spec.cols, spec.rows).data
  const safeChars = chars.length > 0 ? chars : [' ']

  for (let index = 0; index < spec.cols * spec.rows; index += 1) {
    const offset = index * 4
    const red = pixels[offset]
    const green = pixels[offset + 1]
    const blue = pixels[offset + 2]
    const rawLum = (0.2126 * red + 0.7152 * green + 0.0722 * blue) / 255
    const lum = adjustLuminance(rawLum, effect.brightness, effect.contrast, effect.invert)
    const level = Math.max(
      0,
      Math.min(COLOR_LEVELS - 1, Math.round(lum * (COLOR_LEVELS - 1))),
    )
    const coverage = Math.min(1, 0.04 + 1.65 * Math.pow(Math.max(0, lum), 0.8))
    const covered = !effect.randomGlyphs || hashCell(index, effect.seed, 8) < coverage
    const char = !covered
      ? ' '
      : effect.randomGlyphs
        ? safeChars[
            Math.floor(hashCell(index, effect.seed, 1) * safeChars.length) %
              safeChars.length
          ]
        : safeChars[
            Math.min(
              safeChars.length - 1,
              Math.max(0, Math.round(lum * (safeChars.length - 1))),
            )
          ]

    cells[index] = {
      char,
      color: levels[level],
      level,
      lum,
    }
  }

  return { spec, cells, chars, colorLevels: levels }
}
