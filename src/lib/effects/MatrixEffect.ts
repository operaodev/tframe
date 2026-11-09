import { FONT_STACK, FONT_WEIGHT } from '@/lib/ascii/grid'
import { sparkleGlyphIndex } from '@/lib/ascii/sparkle'
import { hashCell } from '@/lib/random'
import { AsciiEffect } from '@/lib/effects/AsciiEffect'

/** Rejilla de caracteres con columnas de lluvia en lugar de chispas dispersas. */
export class MatrixEffect extends AsciiEffect {
  protected override drawSparkles(ctx: CanvasRenderingContext2D, tick: number): void {
    if (this.effect.sparkle <= 0.0005) return
    const { cols, rows, cellW, cellH, fontSize } = this.grid.spec
    const localTick = Math.floor(tick * this.effect.sparkleSpeed)
    const intensity = Math.max(0, Math.min(0.2, this.effect.sparkle))
    const activeChance = Math.min(1, 0.18 + intensity * 8)
    const trailBase = 3 + Math.round(intensity * 120)

    ctx.save()
    ctx.font = `${FONT_WEIGHT} ${fontSize}px ${FONT_STACK}`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    if (this.effect.glow > 0) {
      ctx.shadowColor = this.effect.accent
      ctx.shadowBlur = Math.max(1, fontSize * this.effect.glow * 1.1)
    }

    for (let col = 0; col < cols; col += 1) {
      if (hashCell(col, this.effect.seed, 201) > activeChance) continue
      const speed = 0.35 + hashCell(col, this.effect.seed, 202) * 1.5
      const phase = hashCell(col, this.effect.seed, 203)
      const trail = trailBase + Math.floor(hashCell(col, this.effect.seed, 204) * 5)
      const span = rows + trail
      const head = ((localTick * speed + phase * span) % span) - trail
      const headRow = Math.floor(head)

      for (let distance = 0; distance < trail; distance += 1) {
        const row = headRow - distance
        if (row < 0 || row >= rows) continue
        const fade = distance === 0 ? 1 : 1 - distance / trail
        const cellIndex = row * cols + col
        const glyphIndex = sparkleGlyphIndex(
          cellIndex,
          localTick,
          this.effect.seed,
          this.sparkleChars.length,
        )
        const char = this.sparkleChars[glyphIndex]
        ctx.globalAlpha = Math.max(0.08, fade)
        ctx.fillStyle = distance === 0 ? '#ffffff' : this.effect.accent
        ctx.fillText(char, (col + 0.5) * cellW, (row + 0.5) * cellH)
      }
    }

    ctx.restore()
  }
}
