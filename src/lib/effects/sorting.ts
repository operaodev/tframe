import { hashCell } from '@/lib/random'
import type { SortDirection } from '@/lib/types'
import { pixelLuminance } from '@/lib/effects/pixels'

export interface PixelSortOptions {
  direction: SortDirection
  threshold: number
  length: number
  bands: number
  displacement: number
  chroma: number
}

const clamp01 = (value: number) => Math.max(0, Math.min(1, value))

/**
 * Ordena tramos de píxeles por umbral en cada fila/columna y aplica un
 * desplazamiento glitch determinista y separación RGB. Modifica el buffer RGBA.
 */
export function applyPixelSort(
  data: Uint8ClampedArray,
  cols: number,
  rows: number,
  options: PixelSortOptions,
  seed: number,
  beat: number,
): void {
  if (cols < 1 || rows < 1) return

  const vertical = options.direction === 'vertical'
  const lineCount = vertical ? cols : rows
  const lineLength = vertical ? rows : cols
  const bands = clamp01(options.bands)
  const threshold = clamp01(options.threshold)
  const maxRun = Math.max(2, Math.round(clamp01(options.length) * lineLength))
  const displacement = clamp01(options.displacement) * lineLength
  const chroma = clamp01(options.chroma)

  const indexAt = (line: number, position: number): number =>
    (vertical ? position * cols + line : line * cols + position) * 4

  const active = new Uint8Array(lineCount)
  const offsets = new Float32Array(lineCount)
  for (let line = 0; line < lineCount; line += 1) {
    active[line] = hashCell(line, seed, 411) < Math.max(0.001, bands) ? 1 : 0
    offsets[line] = (hashCell(line, seed, 419 + beat) - 0.5) * displacement
  }

  const temp = new Uint8ClampedArray(lineLength * 4)
  const lum = new Float32Array(lineLength)
  const order: number[] = []

  for (let line = 0; line < lineCount; line += 1) {
    if (!active[line]) continue
    const shift = Math.round(offsets[line])

    for (let position = 0; position < lineLength; position += 1) {
      const source = (((position - shift) % lineLength) + lineLength) % lineLength
      const from = indexAt(line, source)
      const to = position * 4
      temp[to] = data[from]
      temp[to + 1] = data[from + 1]
      temp[to + 2] = data[from + 2]
      temp[to + 3] = data[from + 3]
      lum[position] = pixelLuminance(temp, to)
    }

    let start = 0
    while (start < lineLength) {
      if (lum[start] < threshold) {
        start += 1
        continue
      }
      let end = start + 1
      while (end < lineLength && lum[end] >= threshold) end += 1

      const runLength = Math.min(end - start, maxRun)
      if (runLength > 1) {
        order.length = 0
        for (let index = 0; index < runLength; index += 1) {
          order.push(start + index)
        }
        order.sort((a, b) => lum[a] - lum[b])

        const sorted = new Uint8ClampedArray(runLength * 4)
        for (let index = 0; index < runLength; index += 1) {
          const from = order[index] * 4
          sorted[index * 4] = temp[from]
          sorted[index * 4 + 1] = temp[from + 1]
          sorted[index * 4 + 2] = temp[from + 2]
          sorted[index * 4 + 3] = temp[from + 3]
        }
        temp.set(sorted, start * 4)
      }

      start = end
    }

    for (let position = 0; position < lineLength; position += 1) {
      const to = indexAt(line, position)
      const from = position * 4
      data[to] = temp[from]
      data[to + 1] = temp[from + 1]
      data[to + 2] = temp[from + 2]
      data[to + 3] = temp[from + 3]
    }
  }

  if (chroma <= 0.0005) return

  const channel = new Uint8ClampedArray(lineLength)
  for (let line = 0; line < lineCount; line += 1) {
    if (!active[line]) continue
    const shift = Math.round(
      (hashCell(line, seed, 431 + beat) - 0.5) * chroma * lineLength * 0.35,
    )
    for (let position = 0; position < lineLength; position += 1) {
      const source = (((position - shift) % lineLength) + lineLength) % lineLength
      channel[position] = data[indexAt(line, source)]
    }
    for (let position = 0; position < lineLength; position += 1) {
      data[indexAt(line, position)] = channel[position]
    }
  }
}
