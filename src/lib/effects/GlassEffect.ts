import { Delaunay } from 'd3-delaunay'
import { rgba } from '@/lib/ascii/color'
import { DEFAULT_GLASS_PARAMS } from '@/lib/ascii/presets'
import { mulberry32 } from '@/lib/random'
import type { PaneRect, Point, TerminalEffect } from '@/lib/types'
import { CanvasEffect } from '@/lib/effects/CanvasEffect'
import type { EffectRenderOptions } from '@/lib/effects/types'

interface PointLike {
  x: number
  y: number
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value))
}

/** Vidrio prismático: fragmentos Voronoi deterministas que refractan la imagen. */
export class GlassEffect extends CanvasEffect {
  private readonly layer: HTMLCanvasElement
  private readonly layerCtx: CanvasRenderingContext2D
  private bounds: PaneRect | null
  private clip: Point[] | null
  private dirty = false
  private lastBuild = 0

  constructor(options: EffectRenderOptions) {
    super(options)
    this.bounds = options.bounds ?? null
    this.clip = options.clip ?? null
    this.layer = document.createElement('canvas')
    this.layer.width = this.width
    this.layer.height = this.height
    const ctx = this.layer.getContext('2d')
    if (!ctx) throw new Error('Canvas 2D no disponible')
    this.layerCtx = ctx
    this.buildLayer()
  }

  private paneRect(): PaneRect {
    if (!this.bounds) {
      return { x: 0, y: 0, w: this.width, h: this.height }
    }
    return {
      x: this.bounds.x * this.width,
      y: this.bounds.y * this.height,
      w: Math.max(1, this.bounds.w * this.width),
      h: Math.max(1, this.bounds.h * this.height),
    }
  }

  private buildPoints(rect: PaneRect): PointLike[] {
    const params = { ...DEFAULT_GLASS_PARAMS, ...this.effect.params }
    const cols = Math.max(4, Math.min(40, Math.round(params.fragments)))
    const rows = Math.max(1, Math.round((cols * rect.h) / Math.max(1, rect.w)))
    const cellW = rect.w / cols
    const cellH = rect.h / rows
    const jitter = clamp(params.jitter, 0, 1)
    const random = mulberry32(this.effect.seed)
    const points: PointLike[] = []

    for (let row = -1; row <= rows; row += 1) {
      for (let col = -1; col <= cols; col += 1) {
        points.push({
          x: rect.x + (col + 0.5) * cellW + (random() - 0.5) * cellW * jitter * 0.9,
          y: rect.y + (row + 0.5) * cellH + (random() - 0.5) * cellH * jitter * 0.9,
        })
      }
    }

    return points
  }

  private buildLayer(): void {
    const params = { ...DEFAULT_GLASS_PARAMS, ...this.effect.params }
    const fragments = Math.max(4, Math.min(40, Math.round(params.fragments)))
    const rect = this.paneRect()
    const border = (clamp(params.border, 0, 2) / 100) * Math.min(rect.w, rect.h)
    const refraction = clamp(params.refraction, 0, 0.2)
    const maxBlur = clamp(params.blur, 0, 1) * Math.min(rect.w, rect.h) * 0.02
    const blurVariation = clamp(params.blurVariation, 0, 1)
    const tintStrength = clamp(params.tintStrength, 0, 1)

    const points = this.buildPoints(rect)
    const cols = fragments
    const rows = Math.max(1, Math.round((cols * rect.h) / Math.max(1, rect.w)))
    const cellW = rect.w / cols
    const cellH = rect.h / rows
    const delaunay = Delaunay.from(
      points,
      (point) => point.x,
      (point) => point.y,
    )
    const voronoi = delaunay.voronoi([
      rect.x - cellW,
      rect.y - cellH,
      rect.x + rect.w + cellW,
      rect.y + rect.h + cellH,
    ])

    const ctx = this.layerCtx
    const random = mulberry32(this.effect.seed ^ 0x9e3779b9)
    ctx.clearRect(0, 0, this.width, this.height)
    ctx.save()
    ctx.beginPath()
    ctx.rect(rect.x, rect.y, rect.w, rect.h)
    ctx.clip()
    ctx.fillStyle = this.effect.bg
    ctx.fillRect(rect.x, rect.y, rect.w, rect.h)

    const filters: string[] = []
    if (Math.abs(this.effect.brightness - 1) > 0.001) {
      filters.push(`brightness(${this.effect.brightness})`)
    }
    if (Math.abs(this.effect.contrast - 1) > 0.001) {
      filters.push(`contrast(${this.effect.contrast})`)
    }
    if (this.effect.invert) filters.push('invert(1)')
    const baseFilter = filters.join(' ')

    for (let index = 0; index < points.length; index += 1) {
      const polygon = voronoi.cellPolygon(index)
      if (!polygon || polygon.length < 3) continue
      const point = points[index]
      const dx = (point.x - (rect.x + rect.w / 2)) * refraction * 0.35
      const dy = (point.y - (rect.y + rect.h / 2)) * refraction * 0.35
      const scale = 1 + Math.abs(refraction) * 0.2
      const shardBlur = maxBlur * (1 - blurVariation + random() * blurVariation)
      const filter = [
        baseFilter,
        shardBlur > 0.05 ? `blur(${shardBlur.toFixed(2)}px)` : '',
      ]
        .filter(Boolean)
        .join(' ')

      ctx.save()
      ctx.beginPath()
      polygon.forEach((vertex, vertexIndex) => {
        if (vertexIndex === 0) ctx.moveTo(vertex[0], vertex[1])
        else ctx.lineTo(vertex[0], vertex[1])
      })
      ctx.closePath()
      ctx.clip()

      ctx.save()
      if (filter) ctx.filter = filter
      ctx.translate(this.width / 2 + dx, this.height / 2 + dy)
      ctx.scale(scale, scale)
      ctx.translate(-this.width / 2, -this.height / 2)
      ctx.drawImage(this.image, 0, 0, this.width, this.height)
      ctx.restore()

      if (tintStrength > 0.001) {
        const tintAlpha = tintStrength * (0.8 + random() * 0.4)
        ctx.fillStyle = rgba(params.tint, tintAlpha)
        ctx.fillRect(rect.x, rect.y, rect.w, rect.h)
      }
      ctx.restore()

      if (border > 0.05) {
        ctx.save()
        ctx.beginPath()
        polygon.forEach((vertex, vertexIndex) => {
          if (vertexIndex === 0) ctx.moveTo(vertex[0], vertex[1])
          else ctx.lineTo(vertex[0], vertex[1])
        })
        ctx.closePath()
        ctx.strokeStyle = 'rgba(4, 7, 10, 0.92)'
        ctx.lineWidth = border
        ctx.lineJoin = 'round'
        ctx.stroke()

        let cx = 0
        let cy = 0
        polygon.forEach((vertex) => {
          cx += vertex[0]
          cy += vertex[1]
        })
        cx /= polygon.length
        cy /= polygon.length

        ctx.beginPath()
        polygon.forEach((vertex, vertexIndex) => {
          const next = polygon[(vertexIndex + 1) % polygon.length]
          const midX = (vertex[0] + next[0]) / 2
          const midY = (vertex[1] + next[1]) / 2
          if (midY <= cy || midX <= cx) {
            ctx.moveTo(vertex[0], vertex[1])
            ctx.lineTo(next[0], next[1])
          }
        })
        ctx.strokeStyle = `rgba(255, 255, 255, ${(0.4 + random() * 0.24).toFixed(2)})`
        ctx.lineWidth = Math.max(0.9, border * 0.55)
        ctx.stroke()
        ctx.restore()
      }
    }

    ctx.restore()

    if (this.clip && this.clip.length > 2) {
      ctx.save()
      ctx.beginPath()
      this.clip.forEach((vertex, vertexIndex) => {
        const x = vertex.x * this.width
        const y = vertex.y * this.height
        if (vertexIndex === 0) ctx.moveTo(x, y)
        else ctx.lineTo(x, y)
      })
      ctx.closePath()
      ctx.strokeStyle = 'rgba(4, 7, 10, 0.92)'
      ctx.lineWidth = Math.max(1, border)
      ctx.lineJoin = 'round'
      ctx.stroke()
      ctx.restore()
    }

    this.lastBuild = performance.now()
    this.dirty = false
  }

  update(effect: TerminalEffect): void {
    this.effect = effect
    this.dirty = true
  }

  setGeometry(bounds?: PaneRect, clip?: Point[]): void {
    this.bounds = bounds ?? null
    this.clip = clip ?? null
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
