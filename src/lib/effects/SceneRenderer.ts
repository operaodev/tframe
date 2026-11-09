/** Compositor de capas y paneles para vista previa y exportación. */
import type { LayerState, PaneRect, Point, TerminalEffect } from '@/lib/types'
import { DEFAULT_SHAPE_RECT, getPaneGeometries, rectPolygon } from '@/lib/layout/layout'
import { getShapeMaskImage } from '@/lib/layout/maskShape'
import { createShapeFadeCanvas } from '@/lib/layout/shapeFade'
import { createEffectRenderer } from '@/lib/effects/registry'
import type { EffectRenderer } from '@/lib/effects/types'

export interface SceneRendererOptions {
  layers: LayerState[]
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
  maskImage?: CanvasImageSource
  maskRect?: PaneRect
  maskCanvas?: HTMLCanvasElement
}

interface SceneLayer {
  layer: LayerState
  panes: ScenePane[]
}

const FULL_REGION: PaneRect = { x: 0, y: 0, w: 1, h: 1 }

export class SceneRenderer {
  readonly canvas: HTMLCanvasElement
  private readonly ctx: CanvasRenderingContext2D
  private readonly layers: SceneLayer[]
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

      let sourceImage: CanvasImageSource | null = null
      let sourceWidth = 0
      let sourceHeight = 0

      if (layer.source) {
        sourceImage = layer.source.image
        sourceWidth = layer.source.width
        sourceHeight = layer.source.height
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
            sourceImage = composite
            sourceWidth = composite.width
            sourceHeight = composite.height
          }
        }
      }

      if (sourceImage) {
        const geometries = getPaneGeometries(
          layer.layout,
          layer.panes.map((pane) => pane.id),
        )
        const isShape = layer.layout.orientation === 'shape'
        const shapeMode = layer.layout.shapeMode ?? 'independent'
        const originMode = shapeMode === 'independent' ? null : shapeMode
        let panes: ScenePane[] = []

        if (isShape && originMode) {
          const first = layer.panes[0]
          const second = layer.panes[1]
          const driver = first?.effect ? first : second
          if (driver?.effect) {
            let effect: TerminalEffect | null = driver.effect
            if (effect.filter === 'mask') {
              const sibling = driver === first ? second : first
              effect =
                sibling?.effect && sibling.effect.filter !== 'mask'
                  ? sibling.effect
                  : null
            }
            if (effect) {
              const fullRect = rectPolygon({ x: 0, y: 0, w: 1, h: 1 })
              const fadeImage = createShapeFadeCanvas({
                layerWidth: layer.width,
                layerHeight: layer.height,
                shape: layer.layout.shape ?? 'circle',
                shapeRect: layer.layout.shapeRect ?? DEFAULT_SHAPE_RECT,
                mode: originMode,
                fade: layer.layout.shapeFade ?? 0.5,
                customMask: layer.layout.customMask,
                maxWidth: 1200,
              })
              let maskCanvas: HTMLCanvasElement | undefined
              if (fadeImage) {
                maskCanvas = document.createElement('canvas')
                maskCanvas.width = Math.max(1, Math.round(layer.width))
                maskCanvas.height = Math.max(1, Math.round(layer.height))
              }
              panes.push({
                renderer: createEffectRenderer({
                  image: sourceImage!,
                  imageWidth: sourceWidth,
                  imageHeight: sourceHeight,
                  region: FULL_REGION,
                  effect,
                  width: Math.max(1, Math.round(layer.width)),
                  height: Math.max(1, Math.round(layer.height)),
                  bounds: { x: 0, y: 0, w: 1, h: 1 },
                  clip: fullRect,
                  fps: options.fps,
                }),
                polygon: fullRect,
                opacity: Math.max(0, Math.min(1, driver.opacity ?? 1)),
                maskImage: fadeImage ?? undefined,
                maskRect: fadeImage ? { x: 0, y: 0, w: 1, h: 1 } : undefined,
                maskCanvas,
              })
            }
          }
        } else {
          panes = geometries.flatMap((geometry, index) => {
            const pane = layer.panes[index]
            if (!pane?.effect) return []
            let effect = pane.effect
            let bounds = geometry.bounds
            let clip = geometry.polygon
            if (isShape && effect.filter === 'mask') {
              const siblingIndex = index === 0 ? 1 : 0
              const sibling = layer.panes[siblingIndex]
              const siblingGeometry = geometries[siblingIndex]
              if (
                !sibling?.effect ||
                sibling.effect.filter === 'mask' ||
                !siblingGeometry
              ) {
                return []
              }
              effect = sibling.effect
              bounds = siblingGeometry.bounds
              clip = siblingGeometry.polygon
            }
            const maskImage =
              isShape &&
              index === 0 &&
              layer.layout.shape === 'custom' &&
              layer.layout.customMask
                ? getShapeMaskImage(layer.layout.customMask.dataUrl)
                : null
            let maskCanvas: HTMLCanvasElement | undefined
            if (maskImage) {
              maskCanvas = document.createElement('canvas')
              maskCanvas.width = Math.max(1, Math.round(layer.width))
              maskCanvas.height = Math.max(1, Math.round(layer.height))
            }
            return [
              {
                renderer: createEffectRenderer({
                  image: sourceImage!,
                  imageWidth: sourceWidth,
                  imageHeight: sourceHeight,
                  region: FULL_REGION,
                  effect,
                  width: Math.max(1, Math.round(layer.width)),
                  height: Math.max(1, Math.round(layer.height)),
                  bounds,
                  clip,
                  fps: options.fps,
                }),
                polygon: geometry.polygon,
                opacity: Math.max(0, Math.min(1, pane.opacity ?? 1)),
                maskImage: maskImage ?? undefined,
                maskRect: maskImage
                  ? (layer.layout.shapeRect ?? DEFAULT_SHAPE_RECT)
                  : undefined,
                maskCanvas,
              },
            ]
          })
          if (isShape) panes.reverse()
        }
        this.layers.push({ layer, panes })
      }

      previousLayers.push(layer)
    }
  }

  private tracePolygon(polygon: Point[], width: number, height: number): void {
    this.ctx.beginPath()
    polygon.forEach((point, index) => {
      const x = point.x * width
      const y = point.y * height
      if (index === 0) this.ctx.moveTo(x, y)
      else this.ctx.lineTo(x, y)
    })
    this.ctx.closePath()
  }

  private drawSource(layer: LayerState): void {
    const source = layer.source
    if (!source) return
    const scale = Math.max(
      layer.width / Math.max(1, source.width),
      layer.height / Math.max(1, source.height),
    )
    const width = source.width * scale
    const height = source.height * scale
    const x = (layer.width - width) / 2
    const y = (layer.height - height) / 2
    this.ctx.drawImage(source.image, x, y, width, height)
  }

  render(tick: number): void {
    const ctx = this.ctx
    ctx.clearRect(0, 0, this.width, this.height)
    ctx.fillStyle = '#000000'
    ctx.fillRect(0, 0, this.width, this.height)
    ctx.save()
    ctx.scale(this.width / this.projectWidth, this.height / this.projectHeight)

    for (const sceneLayer of this.layers) {
      const { layer } = sceneLayer
      ctx.save()
      ctx.translate(layer.x, layer.y)
      ctx.beginPath()
      ctx.rect(0, 0, layer.width, layer.height)
      ctx.clip()
      ctx.globalAlpha =
        this.opacity *
        layer.opacity *
        (layer.source?.kind === 'background' ? (layer.backgroundOpacity ?? 1) : 1)
      this.drawSource(layer)

      for (const pane of sceneLayer.panes) {
        pane.renderer.render(tick)
        ctx.save()
        this.tracePolygon(pane.polygon, layer.width, layer.height)
        ctx.clip()
        ctx.globalAlpha = this.opacity * layer.opacity * pane.opacity
        if (pane.maskImage && pane.maskCanvas && pane.maskRect) {
          const maskCtx = pane.maskCanvas.getContext('2d')
          if (maskCtx) {
            const width = pane.maskCanvas.width
            const height = pane.maskCanvas.height
            maskCtx.globalCompositeOperation = 'source-over'
            maskCtx.clearRect(0, 0, width, height)
            maskCtx.drawImage(pane.renderer.canvas, 0, 0, width, height)
            maskCtx.globalCompositeOperation = 'destination-in'
            maskCtx.drawImage(
              pane.maskImage,
              pane.maskRect.x * width,
              pane.maskRect.y * height,
              pane.maskRect.w * width,
              pane.maskRect.h * height,
            )
            maskCtx.globalCompositeOperation = 'source-over'
            ctx.drawImage(pane.maskCanvas, 0, 0, layer.width, layer.height)
          }
        } else {
          ctx.drawImage(pane.renderer.canvas, 0, 0, layer.width, layer.height)
        }
        ctx.restore()
      }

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
