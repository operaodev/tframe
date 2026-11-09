import { luminance } from '@/lib/ascii/color'
import type { TerminalEffect } from '@/lib/types'

type TonalEffect = Pick<TerminalEffect, 'brightness' | 'contrast' | 'invert'>

/** Aplica brillo, contraste e inversión a un canal de color. */
export function adjustChannel(value: number, effect: TonalEffect): number {
  let next = (value / 255 - 0.5) * effect.contrast + 0.5
  next *= effect.brightness
  if (effect.invert) next = 1 - next
  return Math.max(0, Math.min(255, Math.round(next * 255)))
}

/** Modifica un buffer RGBA con los ajustes tonales del efecto. */
export function applyAdjustments(data: Uint8ClampedArray, effect: TonalEffect): void {
  for (let offset = 0; offset < data.length; offset += 4) {
    data[offset] = adjustChannel(data[offset], effect)
    data[offset + 1] = adjustChannel(data[offset + 1], effect)
    data[offset + 2] = adjustChannel(data[offset + 2], effect)
  }
}

export function pixelLuminance(data: Uint8ClampedArray, offset: number): number {
  return luminance(data[offset], data[offset + 1], data[offset + 2])
}
