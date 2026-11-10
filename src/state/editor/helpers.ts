import type {
  EffectId,
  FrameBackground,
  LayerMask,
  LayerSource,
  LayerState,
  PaneState,
  PresetId,
  ProjectCanvas,
} from '@/lib/types'
import { createDefaultEffect } from '@/lib/ascii/presets'
import { createId, randomSeed } from '@/lib/random'
import { createLayout, DEFAULT_SHAPE_RECT } from '@/lib/layout/layout'

const INITIAL_PANES: Array<{ preset: PresetId; filter: EffectId }> = [
  { preset: 'matrix-green', filter: 'matrix' },
  { preset: 'pixel-amber', filter: 'pixelart' },
  { preset: 'ascii-phosphor', filter: 'ascii' },
  { preset: 'matrix-blood', filter: 'matrix' },
]

export const INITIAL_CANVAS: ProjectCanvas = {
  width: 1600,
  height: 900,
  opacity: 1,
}

export const DEFAULT_LAYER_MASK: LayerMask = {
  enabled: false,
  kind: 'shape',
  mode: 'inside',
  shape: 'circle',
  rect: { ...DEFAULT_SHAPE_RECT },
  customMask: null,
  gradientMode: 'radial',
  gradientAngle: 135,
  from: 1,
  via: 1,
  to: 0,
  spread: 0.5,
}

export const DEFAULT_FRAME_BACKGROUND: FrameBackground = {
  source: null,
  opacity: 1,
  size: 'cover',
  repeat: 'no-repeat',
  position: 'center',
}

/** Copia una máscara para que las capas no compartan sus estructuras. */
export function cloneLayerMask(mask: LayerMask): LayerMask {
  return {
    ...mask,
    rect: { ...mask.rect },
    customMask: mask.customMask ? { ...mask.customMask } : null,
  }
}

/** Crea los cuatro paneles iniciales con efectos por defecto. */
export function createPanes(): PaneState[] {
  return INITIAL_PANES.map(({ preset, filter }, index) => ({
    id: createId('pane'),
    effect: createDefaultEffect(`Terminal ${index + 1}`, preset, randomSeed(), filter),
    opacity: 1,
  }))
}

/** Crea una capa nueva a tamaño de lienzo y con una distribución inicial. */
export function createLayer(
  canvas: ProjectCanvas,
  name: string,
  source: LayerSource | null = null,
): LayerState {
  const panes = createPanes()
  return {
    id: createId('layer'),
    name,
    visible: true,
    opacity: 1,
    x: 0,
    y: 0,
    width: canvas.width,
    height: canvas.height,
    widthUnit: 'px',
    heightUnit: 'px',
    source,
    backgroundOpacity: 1,
    backgroundSize: 'cover',
    backgroundRepeat: 'no-repeat',
    backgroundPosition: 'center',
    lockAspect: false,
    layout: createLayout(1, 'vertical', 'down'),
    mask: cloneLayerMask(DEFAULT_LAYER_MASK),
    panes,
    selectedPaneId: panes[0].id,
  }
}

export function paneName(index: number): string {
  return `Terminal ${index + 1}`
}

export function layerForPane(
  layers: LayerState[],
  paneId: string,
): LayerState | undefined {
  return layers.find((layer) => layer.panes.some((pane) => pane.id === paneId))
}

/** Devuelve una copia del array de capas con la capa indicada transformada. */
export function updateLayerIn(
  layers: LayerState[],
  layerId: string,
  update: (layer: LayerState) => LayerState,
): LayerState[] {
  return layers.map((layer) => (layer.id === layerId ? update(layer) : layer))
}

export function selectedVisiblePane(
  panes: PaneState[],
  count: number,
  currentId: string,
): string {
  const visible = panes.slice(0, count)
  if (visible.some((pane) => pane.id === currentId)) return currentId
  return visible[0]?.id ?? panes[0].id
}
