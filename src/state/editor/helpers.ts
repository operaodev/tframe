import type {
  EffectId,
  LayerSource,
  LayerState,
  LayoutState,
  PaneState,
  PresetId,
  ProjectCanvas,
} from '@/lib/types'
import { createDefaultEffect } from '@/lib/ascii/presets'
import { createId, randomSeed } from '@/lib/random'
import { createLayout } from '@/lib/layout/layout'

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
    lockAspect: false,
    layout: createLayout(1, 'vertical', 'down'),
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

/**
 * Los paneles de máscara solo tienen sentido dentro de un recorte de forma.
 * Al salir del modo forma se sustituyen por el efecto que copiaban.
 */
export function resolveMaskPanes(panes: PaneState[]): PaneState[] {
  if (!panes.some((pane) => pane.effect?.filter === 'mask')) return panes
  return panes.map((pane, index) => {
    if (pane.effect?.filter !== 'mask') return pane
    const sibling = panes[index === 0 ? 1 : 0]
    if (!sibling?.effect || sibling.effect.filter === 'mask') {
      return { ...pane, effect: null }
    }
    return {
      ...pane,
      effect: { ...sibling.effect, params: { ...sibling.effect.params } },
    }
  })
}

/** Relación de aspecto en píxeles de la forma actual. */
export function shapeAspectFor(layout: LayoutState): number {
  if (layout.shape === 'custom' && layout.customMask) {
    return layout.customMask.width / Math.max(1, layout.customMask.height)
  }
  return 1
}
