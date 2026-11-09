import { CanvasEffect } from '@/lib/effects/CanvasEffect'

/** Renderer de relleno. Los paneles de máscara copian el efecto del panel hermano al componer. */
export class MaskEffect extends CanvasEffect {
  draw(): void {
    // Intencionadamente vacío.
  }
}
