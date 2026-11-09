import { hexToRgb, mixHex } from '@/lib/ascii/color'
import { DEFAULT_THERMAL_PARAMS } from '@/lib/ascii/presets'
import { CanvasEffect } from '@/lib/effects/CanvasEffect'
import { pixelLuminance } from '@/lib/effects/pixels'
import type { TerminalEffect } from '@/lib/types'
import type { EffectRenderOptions } from '@/lib/effects/types'

interface HeatStop {
  t: number
  color: string
}

const HEAT_STOPS: HeatStop[] = [
  { t: 0, color: '#020a35' },
  { t: 0.16, color: '#073b8c' },
  { t: 0.32, color: '#0b8fd1' },
  { t: 0.48, color: '#26d6a4' },
  { t: 0.62, color: '#c8ff4d' },
  { t: 0.76, color: '#ffb000' },
  { t: 0.88, color: '#ff4a1c' },
  { t: 1, color: '#fff7d6' },
]

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value))
}

function heatColor(value: number): string {
  const t = clamp(value, 0, 1)
  let next = HEAT_STOPS[HEAT_STOPS.length - 1]
  let previous = HEAT_STOPS[0]
  for (let index = 1; index < HEAT_STOPS.length; index += 1) {
    if (t <= HEAT_STOPS[index].t) {
      next = HEAT_STOPS[index]
      previous = HEAT_STOPS[index - 1]
      break
    }
  }
  const span = Math.max(0.0001, next.t - previous.t)
  return mixHex(previous.color, next.color, (t - previous.t) / span)
}

/** Cámara térmica: luminancia mapeada a una rampa de calor con animación opcional. */
export class ThermalEffect extends CanvasEffect {
  private readonly layer: HTMLCanvasElement
  private readonly layerCtx: CanvasRenderingContext2D
  private readonly fps: number
  private heatCanvas: HTMLCanvasElement | null = null
  private heatCtx: CanvasRenderingContext2D | null = null
  private heatImage: ImageData | null = null
  private luminance: Float32Array | null = null
  private cols = 0
  private rows = 0
  private dirty = false
  private lastSensitivity = Number.NaN

  constructor(options: EffectRenderOptions) {
    super(options)
    this.fps = Math.max(1, options.fps ?? 20)
    this.layer = document.createElement('canvas')
    this.layer.width = this.width
    this.layer.height = this.height
    const ctx = this.layer.getContext('2d')
    if (!ctx) throw new Error('Canvas 2D no disponible')
    this.layerCtx = ctx
    this.prepare()
  }

  private prepare(): void {
    const cols = Math.max(32, Math.min(200, Math.round(this.effect.columns)))
    const rows = Math.max(1, Math.round((cols * this.height) / Math.max(1, this.width)))
    const sample = this.samplePixels(cols, rows)
    if (!sample) return

    if (!this.heatCanvas || !this.heatCtx || this.cols !== cols || this.rows !== rows) {
      this.cols = cols
      this.rows = rows
      this.heatCanvas = document.createElement('canvas')
      this.heatCanvas.width = cols
      this.heatCanvas.height = rows
      const heatCtx = this.heatCanvas.getContext('2d')
      if (!heatCtx) return
      this.heatCtx = heatCtx
      this.heatImage = new ImageData(cols, rows)
    }

    const luminance = new Float32Array(cols * rows)
    for (let index = 0; index < cols * rows; index += 1) {
      luminance[index] = pixelLuminance(sample.data, index * 4)
    }
    this.luminance = luminance
  }

  private renderHeat(sensitivity: number): void {
    if (!this.luminance || !this.heatCanvas || !this.heatCtx || !this.heatImage) {
      return
    }
    const params = { ...DEFAULT_THERMAL_PARAMS, ...this.effect.params }
    const blur = clamp(params.blur, 0, 1)
    const data = this.heatImage.data

    for (let index = 0; index < this.luminance.length; index += 1) {
      const value = clamp(
        (this.luminance[index] - 0.04) * (0.7 + sensitivity * 2.1),
        0,
        1,
      )
      const color = hexToRgb(heatColor(value))
      const offset = index * 4
      data[offset] = color.r
      data[offset + 1] = color.g
      data[offset + 2] = color.b
      data[offset + 3] = 255
    }
    this.heatCtx.putImageData(this.heatImage, 0, 0)

    const ctx = this.layerCtx
    ctx.clearRect(0, 0, this.width, this.height)
    ctx.fillStyle = '#020a35'
    ctx.fillRect(0, 0, this.width, this.height)
    ctx.save()
    ctx.imageSmoothingEnabled = true
    ctx.imageSmoothingQuality = 'high'
    const blurPx = blur * Math.min(this.width, this.height) * 0.012
    if (blurPx > 0.1) ctx.filter = `blur(${blurPx.toFixed(2)}px)`
    ctx.drawImage(this.heatCanvas, 0, 0, this.width, this.height)
    ctx.restore()

    this.drawGlow(ctx, this.layer, 0.22)
    this.lastSensitivity = sensitivity
  }

  update(effect: TerminalEffect): void {
    this.effect = effect
    this.dirty = true
  }

  draw(ctx: CanvasRenderingContext2D, tick: number): void {
    const params = { ...DEFAULT_THERMAL_PARAMS, ...this.effect.params }

    if (this.dirty) {
      this.prepare()
      this.dirty = false
      this.lastSensitivity = Number.NaN
    }

    const variation = clamp(params.variation, 0, 1)
    const duration = Math.max(0.1, params.duration)
    if (params.animate && variation > 0.001) {
      const center = clamp(params.sensitivity, 0, 1)
      const start = clamp(center - variation, 0, 1)
      const end = clamp(center + variation, 0, 1)
      const seconds = tick / this.fps
      const phase = (seconds / duration) % 2
      const t = phase <= 1 ? phase : 2 - phase
      const eased = t * t * (3 - 2 * t)
      const sensitivity = start + (end - start) * eased
      if (
        !Number.isFinite(this.lastSensitivity) ||
        Math.abs(sensitivity - this.lastSensitivity) >= 0.01
      ) {
        this.renderHeat(sensitivity)
      }
    } else if (!Number.isFinite(this.lastSensitivity)) {
      this.renderHeat(clamp(params.sensitivity, 0, 1))
    }

    this.drawBuffer(ctx, this.layer, false)
  }
}
