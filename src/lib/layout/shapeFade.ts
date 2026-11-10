/** Máscaras alfa de capa: formas, PNG personalizados y degradados from/via/to. */
import type { LayerMask } from '@/lib/types'
import { shapePolygon } from '@/lib/layout/layout'
import { getShapeMaskImage } from '@/lib/layout/maskShape'

export interface LayerMaskRenderOptions {
  width: number
  height: number
  mask: LayerMask
  /** Ancho máximo del canvas de máscara (el alto conserva la proporción). */
  maxWidth?: number
}

const SQRT2 = Math.SQRT2
const INF = 1e9
const MAX_CACHE = 80
const canvasCache = new Map<string, HTMLCanvasElement>()
const dataUrlCache = new Map<string, string>()

function clamp(value: number, min = 0, max = 1): number {
  return Math.max(min, Math.min(max, value))
}

function smoothstep(value: number): number {
  return value * value * (3 - 2 * value)
}

function mix(a: number, b: number, t: number): number {
  return a + (b - a) * t
}

function maskKey(options: LayerMaskRenderOptions, width: number, height: number): string {
  const { mask } = options
  return [
    width,
    height,
    mask.kind,
    mask.mode,
    mask.shape,
    mask.rect.x.toFixed(4),
    mask.rect.y.toFixed(4),
    mask.rect.w.toFixed(4),
    mask.rect.h.toFixed(4),
    mask.customMask
      ? `${mask.customMask.dataUrl.length}:${mask.customMask.dataUrl.slice(-40)}`
      : '',
    mask.gradientMode,
    mask.gradientAngle.toFixed(2),
    mask.from.toFixed(3),
    mask.via.toFixed(3),
    mask.to.toFixed(3),
    mask.spread.toFixed(3),
  ].join('|')
}

function remember(key: string, value: HTMLCanvasElement): void {
  if (canvasCache.size >= MAX_CACHE) {
    const oldest = canvasCache.keys().next().value
    if (oldest) canvasCache.delete(oldest)
  }
  canvasCache.set(key, value)
}

function paintShape(
  ctx: CanvasRenderingContext2D,
  mask: LayerMask,
  width: number,
  height: number,
): void {
  if (mask.kind === 'custom' && mask.customMask) {
    const image = getShapeMaskImage(mask.customMask.dataUrl)
    if (image) {
      ctx.drawImage(
        image,
        mask.rect.x * width,
        mask.rect.y * height,
        mask.rect.w * width,
        mask.rect.h * height,
      )
      return
    }
    ctx.fillRect(
      mask.rect.x * width,
      mask.rect.y * height,
      mask.rect.w * width,
      mask.rect.h * height,
    )
    return
  }

  const polygon = shapePolygon(mask.shape, mask.rect)
  ctx.beginPath()
  polygon.forEach((point, index) => {
    const x = point.x * width
    const y = point.y * height
    if (index === 0) ctx.moveTo(x, y)
    else ctx.lineTo(x, y)
  })
  ctx.closePath()
  ctx.fill()
}

/** Distancia euclídea aproximada al píxel fuente más cercano (chamfer 3-4). */
function distanceTransform(
  source: Uint8Array,
  width: number,
  height: number,
): Float32Array {
  const distance = new Float32Array(width * height)
  for (let index = 0; index < distance.length; index += 1) {
    distance[index] = source[index] ? 0 : INF
  }

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const index = y * width + x
      let value = distance[index]
      if (x > 0 && distance[index - 1] + 1 < value) {
        value = distance[index - 1] + 1
      }
      if (y > 0) {
        if (distance[index - width] + 1 < value) {
          value = distance[index - width] + 1
        }
        if (x > 0 && distance[index - width - 1] + SQRT2 < value) {
          value = distance[index - width - 1] + SQRT2
        }
        if (x < width - 1 && distance[index - width + 1] + SQRT2 < value) {
          value = distance[index - width + 1] + SQRT2
        }
      }
      distance[index] = value
    }
  }

  for (let y = height - 1; y >= 0; y -= 1) {
    for (let x = width - 1; x >= 0; x -= 1) {
      const index = y * width + x
      let value = distance[index]
      if (x < width - 1 && distance[index + 1] + 1 < value) {
        value = distance[index + 1] + 1
      }
      if (y < height - 1) {
        if (distance[index + width] + 1 < value) {
          value = distance[index + width] + 1
        }
        if (x < width - 1 && distance[index + width + 1] + SQRT2 < value) {
          value = distance[index + width + 1] + SQRT2
        }
        if (x > 0 && distance[index + width - 1] + SQRT2 < value) {
          value = distance[index + width - 1] + SQRT2
        }
      }
      distance[index] = value
    }
  }

  return distance
}

function renderGradient(
  ctx: CanvasRenderingContext2D,
  mask: LayerMask,
  width: number,
  height: number,
): void {
  const spread = clamp(mask.spread)
  const stop = (alpha: number) => `rgba(255,255,255,${clamp(alpha)})`

  let gradient: CanvasGradient
  if (mask.gradientMode === 'radial') {
    const centerX = width / 2
    const centerY = height / 2
    const radius = Math.hypot(width, height) / 2
    gradient = ctx.createRadialGradient(centerX, centerY, 0, centerX, centerY, radius)
  } else {
    const radians = (mask.gradientAngle * Math.PI) / 180
    const length =
      Math.abs(width * Math.cos(radians)) + Math.abs(height * Math.sin(radians))
    const centerX = width / 2
    const centerY = height / 2
    const dx = (Math.cos(radians) * length) / 2
    const dy = (Math.sin(radians) * length) / 2
    gradient = ctx.createLinearGradient(
      centerX - dx,
      centerY - dy,
      centerX + dx,
      centerY + dy,
    )
  }

  gradient.addColorStop(0, stop(mask.from))
  gradient.addColorStop(spread, stop(mask.via))
  gradient.addColorStop(1, stop(mask.to))
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, width, height)
}

function renderShapeMask(
  ctx: CanvasRenderingContext2D,
  mask: LayerMask,
  width: number,
  height: number,
): void {
  const shapeCanvas = document.createElement('canvas')
  shapeCanvas.width = width
  shapeCanvas.height = height
  const shapeCtx = shapeCanvas.getContext('2d', { willReadFrequently: true })
  if (!shapeCtx) return

  shapeCtx.clearRect(0, 0, width, height)
  shapeCtx.fillStyle = '#ffffff'
  paintShape(shapeCtx, mask, width, height)

  const image = shapeCtx.getImageData(0, 0, width, height)
  const pixels = image.data
  const total = width * height
  const inside = new Uint8Array(total)
  const outside = new Uint8Array(total)
  let insideCount = 0

  for (let index = 0; index < total; index += 1) {
    const isInside = pixels[index * 4 + 3] > 8 ? 1 : 0
    inside[index] = isInside
    outside[index] = isInside ? 0 : 1
    if (isInside) insideCount += 1
  }

  if (insideCount === 0) {
    const alpha = mask.mode === 'inside' ? 0 : mask.to
    for (let index = 0; index < total; index += 1) {
      pixels[index * 4] = 255
      pixels[index * 4 + 1] = 255
      pixels[index * 4 + 2] = 255
      pixels[index * 4 + 3] = Math.round(clamp(alpha) * 255)
    }
    ctx.putImageData(image, 0, 0)
    return
  }

  const distanceFromInside = distanceTransform(inside, width, height)
  const distanceFromOutside = distanceTransform(outside, width, height)
  let maxOutside = 0
  let maxInside = 0
  for (let index = 0; index < total; index += 1) {
    if (inside[index]) {
      if (distanceFromOutside[index] > maxInside) {
        maxInside = distanceFromOutside[index]
      }
    } else if (distanceFromInside[index] > maxOutside) {
      maxOutside = distanceFromInside[index]
    }
  }

  const spread = clamp(mask.spread)
  const insideWidth = spread * Math.max(1, maxInside)
  const outsideWidth = spread * Math.max(1, maxOutside)

  for (let index = 0; index < total; index += 1) {
    let alpha = 0
    if (inside[index]) {
      const t = clamp(distanceFromOutside[index] / insideWidth)
      alpha = mix(mask.via, mask.from, smoothstep(t))
    } else {
      const t = clamp(distanceFromInside[index] / outsideWidth)
      alpha = mix(mask.via, mask.to, smoothstep(t))
    }
    pixels[index * 4] = 255
    pixels[index * 4 + 1] = 255
    pixels[index * 4 + 2] = 255
    pixels[index * 4 + 3] = Math.round(clamp(alpha) * 255)
  }

  ctx.putImageData(image, 0, 0)
}

/** Construye la máscara alfa de la capa en un canvas reutilizable. */
export function createLayerMaskCanvas(
  options: LayerMaskRenderOptions,
): HTMLCanvasElement | null {
  const layerWidth = Math.max(1, options.width)
  const layerHeight = Math.max(1, options.height)
  const targetWidth = Math.max(64, Math.min(options.maxWidth ?? 512, layerWidth))
  const width = Math.max(1, Math.round(targetWidth))
  const height = Math.max(1, Math.round(width * (layerHeight / layerWidth)))
  const key = maskKey(options, width, height)
  const cached = canvasCache.get(key)
  if (cached) return cached

  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) return null

  ctx.clearRect(0, 0, width, height)
  if (options.mask.kind === 'gradient') {
    renderGradient(ctx, options.mask, width, height)
  } else {
    renderShapeMask(ctx, options.mask, width, height)
  }

  remember(key, canvas)
  return canvas
}

/** La misma máscara como data URL, lista para `mask-image`. */
export function createLayerMaskDataUrl(options: LayerMaskRenderOptions): string | null {
  const layerWidth = Math.max(1, options.width)
  const layerHeight = Math.max(1, options.height)
  const targetWidth = Math.max(64, Math.min(options.maxWidth ?? 512, layerWidth))
  const width = Math.max(1, Math.round(targetWidth))
  const height = Math.max(1, Math.round(width * (layerHeight / layerWidth)))
  const key = maskKey(options, width, height)
  const cached = dataUrlCache.get(key)
  if (cached) return cached

  const canvas = createLayerMaskCanvas(options)
  if (!canvas) return null
  const dataUrl = canvas.toDataURL('image/png')
  if (dataUrlCache.size >= MAX_CACHE) {
    const oldest = dataUrlCache.keys().next().value
    if (oldest) dataUrlCache.delete(oldest)
  }
  dataUrlCache.set(key, dataUrl)
  return dataUrl
}
