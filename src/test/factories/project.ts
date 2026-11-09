import type {
  LayerDocument,
  LayoutState,
  PaneState,
  ProjectCanvas,
  ProjectDocument,
} from '@/lib/types'

export function createPane(id = 'pane-1'): PaneState {
  return { id, effect: null, opacity: 1 }
}

export function createLayout(overrides: Partial<LayoutState> = {}): LayoutState {
  return {
    count: 1,
    orientation: 'vertical',
    cuts: [],
    diagonalDirection: 'down',
    ...overrides,
  }
}

export function createLayerDocument(
  overrides: Partial<LayerDocument> = {},
): LayerDocument {
  const pane = createPane()
  return {
    id: 'layer-1',
    name: 'Capa 1',
    visible: true,
    opacity: 1,
    x: 0,
    y: 0,
    width: 1600,
    height: 900,
    widthUnit: 'px',
    heightUnit: 'px',
    source: null,
    backgroundOpacity: 1,
    lockAspect: false,
    layout: createLayout(),
    panes: [pane],
    selectedPaneId: pane.id,
    ...overrides,
  }
}

export function createCanvas(overrides: Partial<ProjectCanvas> = {}): ProjectCanvas {
  return { width: 1600, height: 900, opacity: 1, ...overrides }
}

export function createProjectDocument(
  overrides: Partial<ProjectDocument> = {},
): ProjectDocument {
  return {
    schemaVersion: 1,
    type: 'LAB',
    name: 'Proyecto de prueba',
    canvas: createCanvas(),
    layers: [createLayerDocument()],
    ...overrides,
  }
}
