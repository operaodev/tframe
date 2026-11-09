import { DEFAULT_PIXEL_SORT_PARAMS } from '@/lib/ascii/presets'
import { CanvasEffect } from '@/lib/effects/CanvasEffect'
import { applyPixelSort } from '@/lib/effects/sorting'
import type { EffectRenderOptions } from '@/lib/effects/types'

/** Efecto de ordenación de píxeles y glitch con bandas desplazadas animadas. */
export class PixelSortEffect extends CanvasEffect {
  private readonly cols: number
  private readonly rows: number
  private readonly layer: HTMLCanvasElement
  private readonly layerCtx: CanvasRenderingContext2D | null
  private readonly basePixels: ImageData | null
  private lastBeat = Number.NaN

  constructor(options: EffectRenderOptions) {
    super(options)

    this.cols = Math.max(24, Math.min(240, Math.round(this.effect.columns)))
    this.rows = Math.max(
      1,
      Math.round((this.cols * this.height) / Math.max(1, this.width)),
    )

    this.layer = document.createElement('canvas')
    this.layer.width = this.cols
    this.layer.height = this.rows
    this.layerCtx = this.layer.getContext('2d')
    this.basePixels = this.samplePixels(this.cols, this.rows)
  }

  private renderBeat(beat: number): void {
    if (!this.layerCtx || !this.basePixels) return

    const pixels = new ImageData(
      new Uint8ClampedArray(this.basePixels.data),
      this.cols,
      this.rows,
    )
    applyPixelSort(
      pixels.data,
      this.cols,
      this.rows,
      { ...DEFAULT_PIXEL_SORT_PARAMS, ...this.effect.params },
      this.effect.seed,
      beat,
    )
    this.layerCtx.putImageData(pixels, 0, 0)
  }

  draw(ctx: CanvasRenderingContext2D, tick: number): void {
    const speed = Math.max(0.1, this.effect.sparkleSpeed)
    const beat = Math.floor((tick * speed) / 4)
    if (beat !== this.lastBeat) {
      this.lastBeat = beat
      this.renderBeat(beat)
    }

    this.drawBuffer(ctx, this.layer, false)
    this.drawGlow(ctx, this.layer, 0.28)
  }
}
