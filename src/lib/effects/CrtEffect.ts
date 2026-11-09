import { rgba } from '@/lib/ascii/color'
import { DEFAULT_CRT_PARAMS } from '@/lib/ascii/presets'
import type { TerminalEffect } from '@/lib/types'
import { CanvasEffect } from '@/lib/effects/CanvasEffect'
import type { EffectRenderOptions } from '@/lib/effects/types'

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value))
}

/** Monitor CRT: rejilla de píxeles, aberración RGB, bloom y viñeta. */
export class CrtEffect extends CanvasEffect {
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
    const params = { ...DEFAULT_CRT_PARAMS, ...this.effect.params }
    const chromatic = clamp(params.chromatic, 0, 1)
    const mask = clamp(params.mask, 0, 1)
    const bloom = clamp(params.bloom, 0, 1)
    const vignette = clamp(params.vignette, 0, 1)
    const cols = Math.max(32, Math.min(240, Math.round(this.effect.columns)))
    const rows = Math.max(1, Math.round((cols * this.height) / Math.max(1, this.width)))

    const sample = this.samplePixels(cols, rows, false)
    const ctx = this.layerCtx
    ctx.clearRect(0, 0, this.width, this.height)
    ctx.fillStyle = '#000000'
    ctx.fillRect(0, 0, this.width, this.height)
    if (!sample) return

    const channels = ['red', 'green', 'blue'] as const
    const canvases = channels.map((channel) => {
      const canvas = document.createElement('canvas')
      canvas.width = cols
      canvas.height = rows
      const channelCtx = canvas.getContext('2d')
      if (!channelCtx) return canvas
      const image = new ImageData(cols, rows)
      const source = sample.data
      for (let index = 0; index < cols * rows; index += 1) {
        const offset = index * 4
        if (channel === 'red') image.data[offset] = source[offset]
        if (channel === 'green') image.data[offset + 1] = source[offset + 1]
        if (channel === 'blue') image.data[offset + 2] = source[offset + 2]
        image.data[offset + 3] = 255
      }
      channelCtx.putImageData(image, 0, 0)
      return canvas
    })

    const shift = chromatic * this.width * 0.005
    ctx.save()
    ctx.globalCompositeOperation = 'lighter'
    ctx.imageSmoothingEnabled = false
    const drawChannel = (canvas: HTMLCanvasElement, dx: number) => {
      ctx.save()
      ctx.translate(dx, 0)
      ctx.drawImage(canvas, 0, 0, this.width, this.height)
      ctx.restore()
    }
    drawChannel(canvases[1], 0)
    drawChannel(canvases[0], -shift)
    drawChannel(canvases[2], shift)
    ctx.restore()

    if (bloom > 0.01) {
      const radius = Math.max(1, Math.min(this.width, this.height) * 0.012 * bloom)
      ctx.save()
      ctx.globalAlpha = bloom * 0.55
      ctx.filter = `blur(${radius.toFixed(2)}px)`
      ctx.imageSmoothingEnabled = true
      ctx.drawImage(this.layer, 0, 0, this.width, this.height)
      ctx.restore()
    }

    if (mask > 0.01) {
      const cellW = this.width / cols
      const cellH = this.height / rows
      const line = Math.max(1, Math.min(cellW, cellH) * 0.18 * mask)
      ctx.save()
      ctx.strokeStyle = rgba('#000000', 0.3 + mask * 0.4)
      ctx.lineWidth = line
      for (let x = cellW; x < this.width; x += cellW) {
        ctx.beginPath()
        ctx.moveTo(x, 0)
        ctx.lineTo(x, this.height)
        ctx.stroke()
      }
      for (let y = cellH; y < this.height; y += cellH) {
        ctx.beginPath()
        ctx.moveTo(0, y)
        ctx.lineTo(this.width, y)
        ctx.stroke()
      }
      ctx.restore()
    }

    if (vignette > 0.01) {
      const gradient = ctx.createRadialGradient(
        this.width / 2,
        this.height / 2,
        Math.min(this.width, this.height) * 0.22,
        this.width / 2,
        this.height / 2,
        Math.max(this.width, this.height) * 0.72,
      )
      gradient.addColorStop(0, 'rgba(0,0,0,0)')
      gradient.addColorStop(1, rgba('#000000', vignette * 0.82))
      ctx.save()
      ctx.fillStyle = gradient
      ctx.fillRect(0, 0, this.width, this.height)
      ctx.restore()
    }

    this.lastBuild = performance.now()
    this.dirty = false
  }

  update(effect: TerminalEffect): void {
    this.effect = effect
    this.dirty = true
  }

  draw(ctx: CanvasRenderingContext2D): void {
    const now = performance.now()
    if (this.dirty && now - this.lastBuild >= 70) {
      this.buildLayer()
    }
    this.drawBuffer(ctx, this.layer, false)
  }
}
