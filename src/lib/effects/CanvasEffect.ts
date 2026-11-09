import type { PaneRect, TerminalEffect } from '@/lib/types'
import { applyAdjustments } from '@/lib/effects/pixels'
import type { EffectRenderer, EffectRenderOptions } from '@/lib/effects/types'

/**
 * Ciclo de vida compartido del canvas para todos los efectos.
 * Los efectos concretos solo implementan `draw`; aquí viven el limpiado,
 * las scanlines y el muestreo de la imagen original.
 */
export abstract class CanvasEffect implements EffectRenderer {
  readonly canvas: HTMLCanvasElement
  protected readonly ctx: CanvasRenderingContext2D
  protected effect: TerminalEffect
  protected readonly image: CanvasImageSource
  protected readonly imageWidth: number
  protected readonly imageHeight: number
  protected readonly region: PaneRect
  protected readonly width: number
  protected readonly height: number

  constructor(options: EffectRenderOptions) {
    this.width = Math.max(1, Math.round(options.width))
    this.height = Math.max(1, Math.round(options.height))
    this.effect = options.effect
    this.image = options.image
    this.imageWidth = options.imageWidth
    this.imageHeight = options.imageHeight
    this.region = options.region

    this.canvas = options.canvas ?? document.createElement('canvas')
    this.canvas.width = this.width
    this.canvas.height = this.height
    const ctx = this.canvas.getContext('2d')
    if (!ctx) throw new Error('Canvas 2D no disponible')
    this.ctx = ctx
  }

  abstract draw(ctx: CanvasRenderingContext2D, tick: number): void

  render(tick: number): void {
    this.ctx.clearRect(0, 0, this.width, this.height)
    this.draw(this.ctx, tick)
    this.drawScanlines()
  }

  dispose(): void {
    // Los efectos con recursos externos pueden sobrescribirlo.
  }

  protected scanlineMetrics(): { step: number; lineHeight: number } {
    const step = Math.max(2, Math.round(this.height / 170))
    return { step, lineHeight: Math.max(1, Math.round(step / 3)) }
  }

  protected drawScanlines(): void {
    if (this.effect.scanlines <= 0.0005) return
    const { step, lineHeight } = this.scanlineMetrics()
    const ctx = this.ctx
    ctx.save()
    ctx.globalAlpha = Math.min(0.6, this.effect.scanlines * 0.42)
    ctx.fillStyle = '#000000'
    for (let y = 0; y < this.height; y += step) {
      ctx.fillRect(0, y, this.width, lineHeight)
    }
    ctx.restore()
  }

  /** Muestrea la imagen a baja resolución y aplica los ajustes tonales. */
  protected samplePixels(cols: number, rows: number, smoothing = true): ImageData | null {
    const width = Math.max(1, Math.round(cols))
    const height = Math.max(1, Math.round(rows))
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    if (!ctx) return null

    ctx.imageSmoothingEnabled = smoothing
    ctx.imageSmoothingQuality = 'high'
    ctx.clearRect(0, 0, width, height)
    ctx.drawImage(
      this.image,
      this.region.x * this.imageWidth,
      this.region.y * this.imageHeight,
      Math.max(1, this.region.w * this.imageWidth),
      Math.max(1, this.region.h * this.imageHeight),
      0,
      0,
      width,
      height,
    )

    const pixels = ctx.getImageData(0, 0, width, height)
    applyAdjustments(pixels.data, this.effect)
    return pixels
  }

  protected drawBuffer(
    ctx: CanvasRenderingContext2D,
    source: CanvasImageSource,
    smooth = false,
  ): void {
    ctx.imageSmoothingEnabled = smooth
    ctx.drawImage(source, 0, 0, this.width, this.height)
  }

  protected drawGlow(
    ctx: CanvasRenderingContext2D,
    source: CanvasImageSource,
    strength = 0.4,
  ): void {
    if (this.effect.glow <= 0.0005) return
    const radius = Math.max(
      1,
      Math.round(Math.min(this.width, this.height) * 0.014 * this.effect.glow),
    )
    ctx.save()
    ctx.globalAlpha = Math.min(0.55, this.effect.glow * strength)
    ctx.filter = `blur(${radius}px)`
    ctx.imageSmoothingEnabled = true
    ctx.drawImage(source, 0, 0, this.width, this.height)
    ctx.restore()
  }
}
