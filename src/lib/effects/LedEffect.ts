import { hexToRgb, mixHex, rgba } from '@/lib/ascii/color'
import { DEFAULT_LED_PARAMS } from '@/lib/ascii/presets'
import { CanvasEffect } from '@/lib/effects/CanvasEffect'
import { pixelLuminance } from '@/lib/effects/pixels'
import type { EffectRenderOptions } from '@/lib/effects/types'
import type { TerminalEffect } from '@/lib/types'

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value))
}

/** Matriz LED circular: un punto luminoso por cada celda muestreada. */
export class LedEffect extends CanvasEffect {
  private readonly layer: HTMLCanvasElement
  private readonly layerCtx: CanvasRenderingContext2D
  private dirty = false
  private lastBuild = 0

  constructor(options: EffectRenderOptions) {
    super(options)
    this.layer = document.createElement('canvas')
    this.layer.width = this.width
    this.layer.height = this.height
    const ctx = this.layer.getContext('2d')
    if (!ctx) throw new Error('Canvas 2D no disponible')
    this.layerCtx = ctx
    this.buildLayer()
  }

  private buildLayer(): void {
    const cols = Math.max(16, Math.min(200, Math.round(this.effect.columns)))
    const rows = Math.max(1, Math.round((cols * this.height) / Math.max(1, this.width)))
    const params = { ...DEFAULT_LED_PARAMS, ...this.effect.params }
    const dotSize = clamp(params.dotSize, 0.15, 1)
    const cutoff = clamp(params.cutoff, 0, 1)

    const sample = this.samplePixels(cols, rows)
    const data = sample?.data
    const ctx = this.layerCtx
    const cellW = this.width / cols
    const cellH = this.height / rows
    const radius = (Math.min(cellW, cellH) * dotSize) / 2

    ctx.clearRect(0, 0, this.width, this.height)
    ctx.fillStyle = this.effect.bg
    ctx.fillRect(0, 0, this.width, this.height)

    const offColor = rgba(this.effect.fg, 0.12)

    for (let index = 0; index < cols * rows; index += 1) {
      if (!data) continue
      const col = index % cols
      const row = Math.floor(index / cols)
      const offset = index * 4
      const lum = pixelLuminance(data, offset)
      const cx = (col + 0.5) * cellW
      const cy = (row + 0.5) * cellH

      ctx.beginPath()
      if (lum < cutoff) {
        ctx.globalAlpha = 1
        ctx.fillStyle = offColor
        ctx.arc(cx, cy, radius * 0.7, 0, Math.PI * 2)
        ctx.fill()
        continue
      }

      const intensity = (lum - cutoff) / Math.max(0.001, 1 - cutoff)
      const color = mixHex(
        this.effect.fg,
        this.effect.accent,
        Math.max(0, intensity - 0.35) * 1.2,
      )
      ctx.globalAlpha = 0.18 + 0.82 * intensity
      ctx.fillStyle = color
      ctx.arc(cx, cy, radius * (0.72 + 0.28 * intensity), 0, Math.PI * 2)
      ctx.fill()

      if (intensity > 0.55) {
        const center = hexToRgb(this.effect.accent)
        ctx.globalAlpha = (intensity - 0.55) * 1.4
        ctx.fillStyle = `rgb(${center.r}, ${center.g}, ${center.b})`
        ctx.beginPath()
        ctx.arc(cx, cy, radius * 0.36, 0, Math.PI * 2)
        ctx.fill()
      }
    }

    ctx.globalAlpha = 1
    this.drawGlow(ctx, this.layer, 0.6)
    this.lastBuild = performance.now()
    this.dirty = false
  }

  update(effect: TerminalEffect): void {
    this.effect = effect
    this.dirty = true
  }

  draw(ctx: CanvasRenderingContext2D): void {
    const now = performance.now()
    if (this.dirty && now - this.lastBuild >= 60) {
      this.buildLayer()
    }
    this.drawBuffer(ctx, this.layer, false)
  }
}
