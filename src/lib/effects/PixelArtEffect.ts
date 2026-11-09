import { COLOR_LEVELS } from '@/lib/ascii/grid'
import { hexToRgb, mixHex } from '@/lib/ascii/color'
import { CanvasEffect } from '@/lib/effects/CanvasEffect'
import { pixelLuminance } from '@/lib/effects/pixels'
import type { EffectRenderOptions } from '@/lib/effects/types'

/** Mosaico de bloques construido con píxeles reales en lugar de glifos. */
export class PixelArtEffect extends CanvasEffect {
  private readonly layer: HTMLCanvasElement

  constructor(options: EffectRenderOptions) {
    super(options)
    this.layer = this.buildLayer()
  }

  private buildLayer(): HTMLCanvasElement {
    const cols = Math.max(8, Math.min(240, Math.round(this.effect.columns)))
    const rows = Math.max(1, Math.round((cols * this.height) / Math.max(1, this.width)))
    const layer = document.createElement('canvas')
    layer.width = cols
    layer.height = rows
    const ctx = layer.getContext('2d')
    if (!ctx) return layer

    const pixels = this.samplePixels(cols, rows)
    if (!pixels) return layer

    const data = pixels.data
    const bg = hexToRgb(this.effect.bg)

    for (let index = 0; index < cols * rows; index += 1) {
      const offset = index * 4
      const lum = pixelLuminance(data, offset)
      const level = Math.max(
        0,
        Math.min(COLOR_LEVELS - 1, Math.round(lum * (COLOR_LEVELS - 1))),
      )
      const amount = level / (COLOR_LEVELS - 1)
      const alpha = 0.1 + 0.9 * Math.pow(amount, 1.35)
      const color = hexToRgb(
        mixHex(this.effect.fg, this.effect.accent, Math.max(0, amount - 0.5) * 1.15),
      )
      data[offset] = Math.round(color.r * alpha + bg.r * (1 - alpha))
      data[offset + 1] = Math.round(color.g * alpha + bg.g * (1 - alpha))
      data[offset + 2] = Math.round(color.b * alpha + bg.b * (1 - alpha))
      data[offset + 3] = 255
    }

    ctx.putImageData(pixels, 0, 0)
    return layer
  }

  draw(ctx: CanvasRenderingContext2D): void {
    this.drawBuffer(ctx, this.layer, false)
    this.drawGlow(ctx, this.layer, 0.22)
  }
}
