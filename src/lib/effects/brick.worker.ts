/// <reference lib="webworker" />

import { applyAdjustments } from '@/lib/effects/pixels'
import { paintBrickLayer } from '@/lib/effects/brickPainter'
import type { BrickPaintConfig } from '@/lib/effects/brickPainter'

type InitMessage = {
  type: 'init'
  config: BrickPaintConfig
  imageWidth: number
  imageHeight: number
  brightness: number
  contrast: number
  invert: boolean
}

type ImageMessage = {
  type: 'image'
  bitmap: ImageBitmap
}

type BeatMessage = {
  type: 'beat'
  seed: number
}

type ConfigMessage = {
  type: 'config'
  config: BrickPaintConfig
  brightness: number
  contrast: number
  invert: boolean
}

type IncomingMessage = InitMessage | ImageMessage | BeatMessage | ConfigMessage

const scope = self as unknown as DedicatedWorkerGlobalScope

let config: BrickPaintConfig | null = null
let canvas: OffscreenCanvas | null = null
let ctx: OffscreenCanvasRenderingContext2D | null = null
let sample: Uint8ClampedArray | null = null
let sourceBitmap: ImageBitmap | null = null
let imageWidth = 1
let imageHeight = 1
let tonal = { brightness: 1, contrast: 1, invert: false }

function publish(seed: number, animated: boolean): void {
  if (!config || !ctx || !canvas) return
  const next = { ...config, seed }
  paintBrickLayer(ctx, next, sample, animated)

  if (next.glow > 0.0005) {
    const radius = Math.max(
      1,
      Math.round(Math.min(next.width, next.height) * 0.014 * next.glow),
    )
    ctx.save()
    ctx.globalAlpha = Math.min(0.55, next.glow * 0.22)
    ctx.filter = `blur(${radius}px)`
    ctx.drawImage(canvas, 0, 0)
    ctx.restore()
  }

  try {
    const bitmap = canvas.transferToImageBitmap()
    scope.postMessage({ type: 'frame', bitmap }, [bitmap])
  } catch {
    // El hilo principal conserva la capa síncrona de respaldo.
  }
}

function readSample(): void {
  if (!config || !sourceBitmap) return
  const sampleCanvas = new OffscreenCanvas(config.cols, config.rows)
  const sampleCtx = sampleCanvas.getContext('2d', { willReadFrequently: true })
  if (!sampleCtx) return

  sampleCtx.imageSmoothingEnabled = true
  sampleCtx.imageSmoothingQuality = 'high'
  sampleCtx.clearRect(0, 0, config.cols, config.rows)
  sampleCtx.drawImage(
    sourceBitmap,
    0,
    0,
    imageWidth,
    imageHeight,
    0,
    0,
    config.cols,
    config.rows,
  )
  const pixels = sampleCtx.getImageData(0, 0, config.cols, config.rows)
  applyAdjustments(pixels.data, tonal)
  sample = pixels.data
}

scope.onmessage = (event: MessageEvent<IncomingMessage>) => {
  const message = event.data

  if (message.type === 'init') {
    config = message.config
    imageWidth = message.imageWidth
    imageHeight = message.imageHeight
    tonal = {
      brightness: message.brightness,
      contrast: message.contrast,
      invert: message.invert,
    }
    if (typeof OffscreenCanvas === 'undefined') return
    canvas = new OffscreenCanvas(config.width, config.height)
    ctx = canvas.getContext('2d')
    return
  }

  if (message.type === 'image') {
    sourceBitmap = message.bitmap
    readSample()
    if (config) publish(config.seed, false)
    return
  }

  if (message.type === 'config') {
    const previous = config
    config = message.config
    tonal = {
      brightness: message.brightness,
      contrast: message.contrast,
      invert: message.invert,
    }
    if (
      !previous ||
      previous.cols !== config.cols ||
      previous.rows !== config.rows ||
      !sample
    ) {
      readSample()
    }
    publish(config.seed, config.animateSeed)
    return
  }

  if (message.type === 'beat') {
    if (!config) return
    config = { ...config, seed: message.seed }
    if (sample) publish(message.seed, true)
  }
}
