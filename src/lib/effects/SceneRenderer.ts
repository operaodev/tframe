/** Compositor de fondo del frame, capas, paneles y máscaras de capa. */
import type { FrameBackground, LayerState, Point } from '@/lib/types'
import { getPaneGeometries } from '@/lib/layout/layout'
import { createLayerMaskCanvas } from '@/lib/layout/shapeFade'
import { drawCssBackground } from '@/lib/backgroundCss'
import { createEffectRenderer } from '@/lib/effects/registry'
import type { EffectRenderer } from '@/lib/effects/types'

export interface SceneRendererOptions {
  layers: LayerState[]
  frameBackground?: FrameBackground
  projectWidth: number
  projectHeight: number
  opacity?: number
  width: number
  height: number
  canvas?: HTMLCanvasElement
  fps?: number
}

interface ScenePane {
  renderer: EffectRenderer
  polygon: Point[]
  opacity: number
}

interface SceneSource {
  image: CanvasImageSource
  width: number
  height: number
}

interface SceneLayer {
  layer: LayerState
  panes: ScenePane[]
  source: SceneSource | null
  canvas: HTMLCanvasElement
  ctx: CanvasRenderingContext2D
}

function tracePolygon(
  ctx: CanvasRenderingContext2D,
  polygon: Point[],
  width: number,
  height: number,
): void {
  ctx.beginPath()
  polygon.forEach((point, index) => {
    const x = point.x * width
    const y = point.y * height
    if (index === 0) ctx.moveTo(x, y)
    else ctx.lineTo(x, y)
  })
  ctx.closePath()
}

export class SceneRenderer {
  readonly canvas: HTMLCanvasElement
  private readonly ctx: CanvasRenderingContext2D
  private readonly layers: SceneLayer[]
  private readonly frameBackground: FrameBackground | undefined
  private readonly projectWidth: number
  private readonly projectHeight: number
  private readonly opacity: number
  private readonly width: number
  private readonly height: number

  constructor(options: SceneRendererOptions) {
    this.width = Math.max(1, Math.round(options.width))
    this.height = Math.max(1, Math.round(options.height))
    this.projectWidth = Math.max(1, options.projectWidth)
    this.projectHeight = Math.max(1, options.projectHeight)
    this.opacity = Math.max(0, Math.min(1, options.opacity ?? 1))
    this.frameBackground = options.frameBackground

    this.canvas = options.canvas ?? document.createElement('canvas')
    this.canvas.width = this.width
    this.canvas.height = this.height
    const ctx = this.canvas.getContext('2d', { willReadFrequently: true })
    if (!ctx) throw new Error('Canvas 2D no disponible')
    this.ctx = ctx

    this.layers = []
    const previousLayers: LayerState[] = []

    for (const layer of options.layers) {
      if (!layer.visible) continue

      let source: SceneSource | null = null
      if (layer.source) {
        source = {
          image: layer.source.image,
          width: layer.source.width,
          height: layer.source.height,
        }
      } else {
        const hasEffect = layer.panes
          .slice(0, layer.layout.count)
          .some((pane) => pane.effect)
        if (hasEffect) {
          const composite = createLayerCompositeSource(
            previousLayers,
            options.projectWidth,
            options.projectHeight,
            layer,
            options.fps,
          )
          if (composite) {
            source = {
              image: composite,
              width: composite.width,
              height: composite.height,
            }
          }
        }
      }

      const geometries = getPaneGeometries(
        layer.layout,
        layer.panes.map((pane) => pane.id),
      )
      const panes: ScenePane[] = source
        ? geometries.flatMap((geometry, index) => {
            const pane = layer.panes[index]
            if (!pane?.effect) return []
            return [
              {
                renderer: createEffectRenderer({
                  image: source.image,
                  imageWidth: source.width,
                  imageHeight: source.height,
                  region: { x: 0, y: 0, w: 1, h: 1 },
                  effect: pane.effect,
                  width: Math.max(1, Math.round(layer.width)),
                  height: Math.max(1, Math.round(layer.height)),
                  bounds: geometry.bounds,
                  clip: geometry.polygon,
                  fps: options.fps,
                }),
                polygon: geometry.polygon,
                opacity: Math.max(0, Math.min(1, pane.opacity ?? 1)),
              },
            ]
          })
        : []

      if (!source) {
        previousLayers.push(layer)
        continue
      }

      const layerCanvas = document.createElement('canvas')
      layerCanvas.width = Math.max(1, Math.round(layer.width))
      layerCanvas.height = Math.max(1, Math.round(layer.height))
      const layerCtx = layerCanvas.getContext('2d', { willReadFrequently: true })
      if (!layerCtx) {
        previousLayers.push(layer)
        continue
      }

      this.layers.push({ layer, panes, source, canvas: layerCanvas, ctx: layerCtx })
      previousLayers.push(layer)
    }
  }

  render(tick: number): void {
    const ctx = this.ctx
    ctx.clearRect(0, 0, this.width, this.height)
    ctx.fillStyle = '#000000'
    ctx.fillRect(0, 0, this.width, this.height)
    ctx.save()
    ctx.scale(this.width / this.projectWidth, this.height / this.projectHeight)

    const frameBackground = this.frameBackground
    if (frameBackground?.source) {
      ctx.save()
      ctx.globalAlpha = this.opacity * frameBackground.opacity
      drawCssBackground(ctx, frameBackground.source.image, {
        width: this.projectWidth,
        height: this.projectHeight,
        imageWidth: frameBackground.source.width,
        imageHeight: frameBackground.source.height,
        size: frameBackground.size,
        repeat: frameBackground.repeat,
        position: frameBackground.position,
      })
      ctx.restore()
    }

    for (const sceneLayer of this.layers) {
      const { layer, canvas, ctx: layerCtx, source, panes } = sceneLayer
      layerCtx.clearRect(0, 0, canvas.width, canvas.height)

      if (source) {
        layerCtx.save()
        layerCtx.globalAlpha = Math.max(0, Math.min(1, layer.backgroundOpacity ?? 1))
        drawCssBackground(layerCtx, source.image, {
          width: canvas.width,
          height: canvas.height,
          imageWidth: source.width,
          imageHeight: source.height,
          size: layer.backgroundSize,
          repeat: layer.backgroundRepeat,
          position: layer.backgroundPosition,
        })
        layerCtx.restore()
      }

      for (const pane of panes) {
        pane.renderer.render(tick)
        layerCtx.save()
        tracePolygon(layerCtx, pane.polygon, canvas.width, canvas.height)
        layerCtx.clip()
        layerCtx.globalAlpha = pane.opacity
        layerCtx.drawImage(pane.renderer.canvas, 0, 0, canvas.width, canvas.height)
        layerCtx.restore()
      }

      if (layer.mask?.enabled) {
        const maskCanvas = createLayerMaskCanvas({
          width: layer.width,
          height: layer.height,
          mask: layer.mask,
          maxWidth: Math.min(1600, Math.max(64, Math.round(layer.width))),
        })
        if (maskCanvas) {
          layerCtx.save()
          layerCtx.globalCompositeOperation = 'destination-in'
          layerCtx.drawImage(maskCanvas, 0, 0, canvas.width, canvas.height)
          layerCtx.restore()
        }
      }

      ctx.save()
      ctx.globalAlpha = this.opacity * layer.opacity
      ctx.drawImage(canvas, layer.x, layer.y, layer.width, layer.height)
      ctx.restore()
    }

    ctx.restore()
  }
}

/**
 * Renderiza las capas inferiores a una capa de solo efecto y recorta el
 * resultado al rectángulo de la capa. El canvas resultante sirve como fuente.
 */
export function createLayerCompositeSource(
  layers: LayerState[],
  projectWidth: number,
  projectHeight: number,
  layer: LayerState,
  fps?: number,
): HTMLCanvasElement | null {
  if (layers.length === 0) return null
  const scene = new SceneRenderer({
    layers,
    projectWidth,
    projectHeight,
    width: projectWidth,
    height: projectHeight,
    fps,
  })
  scene.render(0)
  const width = Math.max(1, Math.round(layer.width))
  const height = Math.max(1, Math.round(layer.height))
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  ctx.drawImage(
    scene.canvas,
    layer.x,
    layer.y,
    layer.width,
    layer.height,
    0,
    0,
    width,
    height,
  )
  return canvas
}
