import type { PaneRect, Point, TerminalEffect } from '@/lib/types'

export interface EffectRenderOptions {
  image: CanvasImageSource
  imageWidth: number
  imageHeight: number
  region: PaneRect
  effect: TerminalEffect
  width: number
  height: number
  canvas?: HTMLCanvasElement
  /** Límites del panel en coordenadas normalizadas cuando el efecto usa geometría. */
  bounds?: PaneRect
  /** Polígono del panel en coordenadas normalizadas. */
  clip?: Point[]
  /** Usa un worker con OffscreenCanvas cuando el efecto lo soporta (vista previa). */
  worker?: boolean
  /** FPS de reproducción para las animaciones basadas en tiempo. */
  fps?: number
}

export interface EffectRenderer {
  readonly canvas: HTMLCanvasElement
  render(tick: number): void
  /** Aplica nuevos ajustes sin reconstruir el renderer. */
  update?(effect: TerminalEffect): void
  /** Actualiza la geometría del panel sin reconstruir el renderer. */
  setGeometry?(bounds?: PaneRect, clip?: Point[]): void
  dispose?(): void
}

export interface EffectDefinition {
  id: TerminalEffect['filter']
  labelKey: string
  /** Los efectos de texto esperan a las fuentes monoespaciadas antes de renderizar. */
  usesFonts: boolean
  /** La exportación de código puede reconstruir este efecto desde una rejilla de caracteres. */
  textCode: boolean
  create: (options: EffectRenderOptions) => EffectRenderer
}
