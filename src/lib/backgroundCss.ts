/** Pinta fondos con las opciones CSS size/repeat/position en un canvas 2D. */
import type { BackgroundRepeat, BackgroundSize } from '@/lib/types'

export interface CssBackgroundOptions {
  width: number
  height: number
  imageWidth: number
  imageHeight: number
  size: BackgroundSize
  repeat: BackgroundRepeat
  position: string
}

const MAX_TILES = 4000

function positionFactors(position: string): { x: number; y: number } {
  const tokens = position.trim().toLowerCase().split(/\s+/)
  const horizontal = tokens.find((token) => token === 'left' || token === 'right')
  const vertical = tokens.find((token) => token === 'top' || token === 'bottom')
  return {
    x: horizontal === 'left' ? 0 : horizontal === 'right' ? 1 : 0.5,
    y: vertical === 'top' ? 0 : vertical === 'bottom' ? 1 : 0.5,
  }
}

/** Dibuja una imagen repetida como lo haría `background-image` de CSS. */
export function drawCssBackground(
  ctx: CanvasRenderingContext2D,
  image: CanvasImageSource,
  options: CssBackgroundOptions,
): void {
  const width = Math.max(1, options.width)
  const height = Math.max(1, options.height)
  const imageWidth = Math.max(1, options.imageWidth)
  const imageHeight = Math.max(1, options.imageHeight)

  let scale = 1
  if (options.size === 'cover') {
    scale = Math.max(width / imageWidth, height / imageHeight)
  } else if (options.size === 'contain') {
    scale = Math.min(width / imageWidth, height / imageHeight)
  }

  const tileWidth = Math.max(0.5, imageWidth * scale)
  const tileHeight = Math.max(0.5, imageHeight * scale)
  const factors = positionFactors(options.position)
  const startX = (width - tileWidth) * factors.x
  const startY = (height - tileHeight) * factors.y

  const repeatX = options.repeat === 'repeat' || options.repeat === 'repeat-x'
  const repeatY = options.repeat === 'repeat' || options.repeat === 'repeat-y'

  const firstX = repeatX ? startX - Math.ceil(startX / tileWidth) * tileWidth : startX
  const firstY = repeatY ? startY - Math.ceil(startY / tileHeight) * tileHeight : startY

  ctx.save()
  ctx.beginPath()
  ctx.rect(0, 0, width, height)
  ctx.clip()

  let tiles = 0
  for (let y = firstY; y < height + tileHeight; y += tileHeight) {
    if (!repeatY && y > firstY + 0.001) break
    for (let x = firstX; x < width + tileWidth; x += tileWidth) {
      if (!repeatX && x > firstX + 0.001) break
      ctx.drawImage(image, x, y, tileWidth, tileHeight)
      tiles += 1
      if (tiles >= MAX_TILES) {
        ctx.restore()
        return
      }
    }
  }
  ctx.restore()
}
