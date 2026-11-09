import { buildGrid, COLOR_LEVELS, FONT_STACK, FONT_WEIGHT } from '@/lib/ascii/grid'
import type { GridData } from '@/lib/ascii/grid'
import { isSparkleCell, sparkleGlyphIndex } from '@/lib/ascii/sparkle'
import { hashCell } from '@/lib/random'
import { CanvasEffect } from '@/lib/effects/CanvasEffect'
import type { EffectRenderOptions } from '@/lib/effects/types'

/** Efecto de rejilla de caracteres con chispas animadas. */
export class AsciiEffect extends CanvasEffect {
  protected grid: GridData
  protected sparkleChars: string[]
  private readonly base: HTMLCanvasElement
  private readonly baseCtx: CanvasRenderingContext2D

  constructor(options: EffectRenderOptions) {
    super(options)

    this.base = document.createElement('canvas')
    this.base.width = this.width
    this.base.height = this.height
    const baseCtx = this.base.getContext('2d')
    if (!baseCtx) throw new Error('Canvas 2D no disponible')
    this.baseCtx = baseCtx

    this.grid = this.build()
    this.sparkleChars = this.textChars()
    this.buildBase()
  }

  private build(): GridData {
    return buildGrid({
      image: this.image,
      imageWidth: this.imageWidth,
      imageHeight: this.imageHeight,
      region: this.region,
      effect: this.effect,
      paneWidth: this.width,
      paneHeight: this.height,
    })
  }

  private textChars(): string[] {
    const visible = this.grid.chars.filter((char) => char.trim().length > 0)
    return visible.length > 0 ? visible : this.grid.chars
  }

  rebuild(): void {
    this.grid = this.build()
    this.sparkleChars = this.textChars()
    this.buildBase()
    this.render(0)
  }

  protected scanlineMetrics(): { step: number; lineHeight: number } {
    const { cellH } = this.grid.spec
    return {
      step: Math.max(2, Math.round(cellH / 2)),
      lineHeight: Math.max(1, Math.round(cellH / 9)),
    }
  }

  private buildBase(): void {
    const { cols, rows, cellW, cellH, fontSize } = this.grid.spec

    this.baseCtx.clearRect(0, 0, this.width, this.height)
    this.baseCtx.fillStyle = this.effect.bg
    this.baseCtx.fillRect(0, 0, this.width, this.height)

    this.baseCtx.font = `${FONT_WEIGHT} ${fontSize}px ${FONT_STACK}`
    this.baseCtx.textAlign = 'center'
    this.baseCtx.textBaseline = 'middle'

    const buckets: Array<Array<{ char: string; x: number; y: number }>> = Array.from(
      { length: COLOR_LEVELS },
      () => [],
    )

    for (let index = 0; index < this.grid.cells.length; index += 1) {
      const cell = this.grid.cells[index]
      const col = index % cols
      const row = Math.floor(index / cols)
      if (row >= rows) break
      buckets[cell.level].push({
        char: cell.char,
        x: (col + 0.5) * cellW,
        y: (row + 0.5) * cellH,
      })
    }

    if (this.effect.glow > 0) {
      this.baseCtx.shadowBlur = Math.max(1, fontSize * this.effect.glow * 0.55)
    }

    for (let level = 0; level < buckets.length; level += 1) {
      const bucket = buckets[level]
      if (bucket.length === 0) continue
      this.baseCtx.fillStyle = this.grid.colorLevels[level]
      if (this.effect.glow > 0) {
        this.baseCtx.shadowColor = this.grid.colorLevels[level]
      }
      for (const cell of bucket) {
        this.baseCtx.fillText(cell.char, cell.x, cell.y)
      }
    }

    this.baseCtx.shadowBlur = 0
    this.baseCtx.shadowColor = 'transparent'
  }

  draw(ctx: CanvasRenderingContext2D, tick: number): void {
    ctx.drawImage(this.base, 0, 0)
    this.drawSparkles(ctx, tick)
  }

  protected drawSparkles(ctx: CanvasRenderingContext2D, tick: number): void {
    if (this.effect.sparkle <= 0.0005) return
    const { cols, rows, cellW, cellH, fontSize } = this.grid.spec
    const localTick = Math.floor(tick * this.effect.sparkleSpeed)

    ctx.save()
    ctx.font = `${FONT_WEIGHT} ${fontSize}px ${FONT_STACK}`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = this.effect.accent
    if (this.effect.glow > 0) {
      ctx.shadowColor = this.effect.accent
      ctx.shadowBlur = Math.max(1, fontSize * this.effect.glow * 0.8)
    }

    const total = cols * rows
    for (let index = 0; index < total; index += 1) {
      if (!isSparkleCell(index, localTick, this.effect.sparkle, this.effect.seed)) {
        continue
      }
      const col = index % cols
      const row = Math.floor(index / cols)
      const glyphIndex = sparkleGlyphIndex(
        index,
        localTick,
        this.effect.seed,
        this.sparkleChars.length,
      )
      const char = this.sparkleChars[glyphIndex]
      const bright = hashCell(index, this.effect.seed, 105) > 0.82
      ctx.fillStyle = bright ? '#ffffff' : this.effect.accent
      ctx.fillText(char, (col + 0.5) * cellW, (row + 0.5) * cellH)
    }

    ctx.restore()
  }
}
