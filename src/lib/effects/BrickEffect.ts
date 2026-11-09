import { CanvasEffect } from '@/lib/effects/CanvasEffect'
import { brickPaintConfig, paintBrickLayer } from '@/lib/effects/brickPainter'
import type { BrickPaintConfig } from '@/lib/effects/brickPainter'
import type { EffectRenderOptions } from '@/lib/effects/types'
import type { TerminalEffect } from '@/lib/types'

interface BrickWorkerInit {
  type: 'init'
  config: BrickPaintConfig
  imageWidth: number
  imageHeight: number
  brightness: number
  contrast: number
  invert: boolean
}

interface BrickWorkerBeat {
  type: 'beat'
  seed: number
}

interface BrickWorkerConfigMessage {
  type: 'config'
  config: BrickPaintConfig
  brightness: number
  contrast: number
  invert: boolean
}

interface BrickWorkerFrame {
  type: 'frame'
  bitmap: ImageBitmap
}

/** Mosaico de ladrillos voxel: geometría cacheada en el hilo principal y semilla animada en un worker. */
export class BrickEffect extends CanvasEffect {
  private config: BrickPaintConfig
  private readonly layer: HTMLCanvasElement
  private readonly layerCtx: CanvasRenderingContext2D
  private baseSample: Uint8ClampedArray | null
  private worker?: Worker
  private workerBitmap?: ImageBitmap
  private configTimer: ReturnType<typeof setTimeout> | null = null
  private lastBeat = Number.NaN
  private lastTick = 0
  private disposed = false

  constructor(options: EffectRenderOptions) {
    super(options)

    this.config = brickPaintConfig(this.effect, this.width, this.height)
    this.layer = document.createElement('canvas')
    this.layer.width = this.width
    this.layer.height = this.height
    const ctx = this.layer.getContext('2d')
    if (!ctx) throw new Error('Canvas 2D no disponible')
    this.layerCtx = ctx

    this.baseSample = this.samplePixels(this.config.cols, this.config.rows)?.data ?? null
    this.renderSync(this.effect.seed, false)

    if (options.worker) this.startWorker()
  }

  private renderSync(seed: number, animated: boolean): void {
    paintBrickLayer(this.layerCtx, { ...this.config, seed }, this.baseSample, animated)
    this.drawGlow(this.layerCtx, this.layer, 0.22)
  }

  private startWorker(): void {
    if (typeof Worker === 'undefined' || typeof createImageBitmap !== 'function') {
      return
    }

    try {
      const worker = new Worker(new URL('./brick.worker.ts', import.meta.url), {
        type: 'module',
      })
      this.worker = worker

      worker.onmessage = (event: MessageEvent<BrickWorkerFrame>) => {
        if (event.data.type !== 'frame') return
        this.workerBitmap?.close()
        this.workerBitmap = event.data.bitmap
        // Al pausar se detiene el bucle RAF; pintamos el frame actualizado aquí.
        if (!this.disposed) this.render(this.lastTick)
      }

      worker.onerror = () => {
        worker.terminate()
        if (this.worker !== worker) return
        this.worker = undefined
        this.baseSample =
          this.samplePixels(this.config.cols, this.config.rows)?.data ?? null
        this.renderSync(this.effect.seed, false)
      }

      const init: BrickWorkerInit = {
        type: 'init',
        config: this.config,
        imageWidth: this.imageWidth,
        imageHeight: this.imageHeight,
        brightness: this.effect.brightness,
        contrast: this.effect.contrast,
        invert: this.effect.invert,
      }
      worker.postMessage(init)

      void createImageBitmap(this.image)
        .then((bitmap) => {
          if (this.worker === worker) {
            worker.postMessage({ type: 'image', bitmap }, [bitmap])
          } else {
            bitmap.close()
          }
        })
        .catch(() => undefined)
    } catch {
      this.worker = undefined
    }
  }

  update(effect: TerminalEffect): void {
    this.effect = effect
    this.config = brickPaintConfig(effect, this.width, this.height)
    this.lastBeat = Number.NaN

    if (!this.worker) {
      this.baseSample =
        this.samplePixels(this.config.cols, this.config.rows)?.data ?? null
      this.renderSync(effect.seed, false)
      return
    }

    this.scheduleWorkerConfig()
  }

  private scheduleWorkerConfig(): void {
    if (this.configTimer !== null) return
    this.configTimer = setTimeout(() => {
      this.configTimer = null
      const worker = this.worker
      if (!worker) return
      const message: BrickWorkerConfigMessage = {
        type: 'config',
        config: this.config,
        brightness: this.effect.brightness,
        contrast: this.effect.contrast,
        invert: this.effect.invert,
      }
      worker.postMessage(message)
    }, 60)
  }

  private beatFor(tick: number): number {
    const speed = Math.max(0.1, this.effect.sparkleSpeed)
    return Math.floor((tick * speed) / 10)
  }

  private seedFor(beat: number): number {
    return (this.effect.seed + Math.imul(beat, 9973)) >>> 0
  }

  draw(ctx: CanvasRenderingContext2D, tick: number): void {
    this.lastTick = tick
    if (this.config.animateSeed) {
      const beat = this.beatFor(tick)
      if (beat !== this.lastBeat) {
        this.lastBeat = beat
        const seed = this.seedFor(beat)
        if (this.worker) {
          const message: BrickWorkerBeat = { type: 'beat', seed }
          this.worker.postMessage(message)
        } else {
          this.renderSync(seed, true)
        }
      }
    }

    this.drawBuffer(ctx, this.workerBitmap ?? this.layer, false)
  }

  override dispose(): void {
    this.disposed = true
    if (this.configTimer !== null) {
      clearTimeout(this.configTimer)
      this.configTimer = null
    }
    this.worker?.terminate()
    this.worker = undefined
    this.workerBitmap?.close()
    this.workerBitmap = undefined
  }
}
