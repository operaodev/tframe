import { hashCell } from '@/lib/random'

export function sparklePeriod(intensity: number): number {
  return Math.max(2, Math.round(1 / Math.max(0.0005, intensity)))
}

/**
 * Calendario de chispas determinista. Una celda permanece encendida uno o dos
 * ticks y se repite cada `period` ticks para que las exportaciones coincidan.
 */
export function isSparkleCell(
  index: number,
  tick: number,
  intensity: number,
  seed: number,
): boolean {
  if (intensity <= 0.0005) return false
  const period = sparklePeriod(intensity)
  const offset = Math.floor(hashCell(index, seed, 101) * period)
  const activeTicks = hashCell(index, seed, 102) < 0.18 ? 2 : 1
  const local = (((tick + offset) % period) + period) % period
  return local < activeTicks
}

export function sparkleGlyphIndex(
  index: number,
  tick: number,
  seed: number,
  charsetLength: number,
): number {
  if (charsetLength <= 0) return 0
  return (
    Math.floor(hashCell(index + tick * 131, seed, 103) * charsetLength) % charsetLength
  )
}

export function sparkleDelaySeconds(index: number, seed: number): number {
  return hashCell(index, seed, 104) * 2.4
}
