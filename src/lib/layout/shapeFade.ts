/** Máscaras de desvanecimiento y esparcimiento para formas. */
import type { PaneRect, ShapeComposition, ShapeKind, ShapeMask } from '@/lib/types'
import { shapePolygon } from '@/lib/layout/layout'
import { getShapeMaskImage } from '@/lib/layout/maskShape'

type OriginMode = Exclude<ShapeComposition, 'independent'>

export const DEFAULT_SHAPE_FADE = 0.5

export interface ShapeFadeOptions {
  layerWidth: number
  layerHeight: number
  shape: ShapeKind
  shapeRect: PaneRect
  mode: OriginMode
  fade: number
  customMask?: ShapeMask
  /** Ancho máximo de la máscara en píxeles (el alto conserva la proporción de la capa). */
  maxWidth?: number
}

const SQRT2 = Math.SQRT2
const INF = 1e9

function paintShape(
  ctx: CanvasRenderingContext2D,
  options: ShapeFadeOptions,
  width: number,
  height: number,
): void {
  const { shape, shapeRect, customMask } = options
  if (shape === 'custom' && customMask) {
    const image = getShapeMaskImage(customMask.dataUrl)
    if (image) {
      ctx.drawImage(
        image,
        shapeRect.x * width,
        shapeRect.y * height,
        shapeRect.w * width,
        shapeRect.h * height,
      )
      return
    }
    ctx.fillRect(
      shapeRect.x * width,
      shapeRect.y * height,
      shapeRect.w * width,
      shapeRect.h * height,
    )
    return
  }

  const polygon = shapePolygon(shape, shapeRect)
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

function smoothstep(value: number): number {
  return value * value * (3 - 2 * value)
}

/**
 * Construye la máscara alfa de las composiciones de origen.
 * - `outside-in`: visible fuera y se desvanece hacia dentro de la forma.
 * - `inside-out`: visible dentro y se esparce hacia el resto del lienzo.
 * El valor de fade controla hasta dónde llega la transición.
 */
export function createShapeFadeCanvas(
  options: ShapeFadeOptions,
): HTMLCanvasElement | null {
  const layerWidth = Math.max(1, options.layerWidth)
  const layerHeight = Math.max(1, options.layerHeight)
  const targetWidth = Math.max(64, Math.min(options.maxWidth ?? 512, layerWidth))
  const width = Math.max(1, Math.round(targetWidth))
  const height = Math.max(1, Math.round(width * (layerHeight / layerWidth)))
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) return null

  ctx.clearRect(0, 0, width, height)
  ctx.fillStyle = '#ffffff'
  paintShape(ctx, options, width, height)

  const image = ctx.getImageData(0, 0, width, height)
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
    const alpha = options.mode === 'outside-in' ? 255 : 0
    for (let index = 0; index < total; index += 1) {
      pixels[index * 4] = 255
      pixels[index * 4 + 1] = 255
      pixels[index * 4 + 2] = 255
      pixels[index * 4 + 3] = alpha
    }
    ctx.putImageData(image, 0, 0)
    return canvas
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

  const fade = Math.max(0, Math.min(1, options.fade))
  const spread =
    options.mode === 'inside-out'
      ? fade * Math.max(1, maxOutside) * 1.15
      : fade * Math.max(1, maxInside) * 1.15

  for (let index = 0; index < total; index += 1) {
    let alpha = 0
    if (options.mode === 'inside-out') {
      alpha = inside[index]
        ? 1
        : spread <= 0
          ? 0
          : Math.max(0, Math.min(1, 1 - distanceFromInside[index] / spread))
    } else {
      alpha = inside[index]
        ? spread <= 0
          ? 0
          : Math.max(0, Math.min(1, 1 - distanceFromOutside[index] / spread))
        : 1
    }
    alpha = smoothstep(alpha)
    pixels[index * 4] = 255
    pixels[index * 4 + 1] = 255
    pixels[index * 4 + 2] = 255
    pixels[index * 4 + 3] = Math.round(alpha * 255)
  }

  ctx.putImageData(image, 0, 0)
  return canvas
}

/** La misma máscara como data URL, lista para `mask-image`. */
export function createShapeFadeMask(options: ShapeFadeOptions): ShapeMask | null {
  const canvas = createShapeFadeCanvas(options)
  if (!canvas) return null
  return {
    name: options.mode,
    dataUrl: canvas.toDataURL('image/png'),
    width: canvas.width,
    height: canvas.height,
  }
}
