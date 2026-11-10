/** Exportación de imagen estática PNG/WebP. */
import { SceneRenderer } from '@/lib/effects/SceneRenderer'
import type { FrameBackground, LayerState } from '@/lib/types'

export type StillFormat = 'png' | 'webp'

export interface StillExportOptions {
  layers: LayerState[]
  frameBackground?: FrameBackground
  projectWidth: number
  projectHeight: number
  opacity: number
  width: number
  height: number
  format: StillFormat
  quality?: number
  tick?: number
}

export function exportStill(options: StillExportOptions): Promise<Blob> {
  const scene = new SceneRenderer({
    layers: options.layers,
    frameBackground: options.frameBackground,
    projectWidth: options.projectWidth,
    projectHeight: options.projectHeight,
    opacity: options.opacity,
    width: options.width,
    height: options.height,
  })
  scene.render(options.tick ?? 0)

  return new Promise((resolve, reject) => {
    scene.canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob)
        else reject(new Error('No se pudo generar la imagen.'))
      },
      options.format === 'png' ? 'image/png' : 'image/webp',
      options.quality ?? 0.92,
    )
  })
}
