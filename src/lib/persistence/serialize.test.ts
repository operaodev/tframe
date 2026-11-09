import { describe, expect, it } from 'vitest'
import { createDefaultEffect } from '@/lib/ascii/presets'
import {
  cloneProjectState,
  hydrateProject,
  serializeProject,
} from '@/lib/persistence/serialize'
import type { LayerState } from '@/lib/types'
import {
  createCanvas,
  createLayerDocument,
  createLayout,
  createProjectDocument,
} from '@/test/factories/project'

const shapeRect = { x: 0.2, y: 0.1, w: 0.5, h: 0.6 }
const customMask = {
  name: 'astroid',
  dataUrl: 'data:image/png;base64,AA==',
  width: 256,
  height: 256,
}

function createLiveLayer(overrides: Partial<LayerState> = {}): LayerState {
  const effect = createDefaultEffect('Terminal 1', 'matrix-green', 123, 'matrix')
  return {
    id: 'layer-1',
    name: 'Capa 1',
    visible: true,
    opacity: 1,
    x: 10,
    y: 20,
    width: 800,
    height: 600,
    widthUnit: 'px',
    heightUnit: 'px',
    source: null,
    backgroundOpacity: 0.5,
    lockAspect: true,
    layout: createLayout({
      count: 2,
      orientation: 'shape',
      cuts: [0.5],
      shape: 'circle',
      shapeRect: { ...shapeRect },
      shapeMode: 'outside-in',
      shapeFade: 0.4,
      customMask: { ...customMask },
    }),
    panes: [
      { id: 'pane-1', effect, opacity: 0.8 },
      { id: 'pane-2', effect: null, opacity: 1 },
    ],
    selectedPaneId: 'pane-1',
    ...overrides,
  }
}

describe('serialización de proyectos', () => {
  it('clona el estado sin compartir objetos anidados', () => {
    const canvas = createCanvas()
    const layer = createLiveLayer()
    const clone = cloneProjectState(canvas, [layer])
    const cloned = clone.layers[0]

    expect(clone.canvas).not.toBe(canvas)
    expect(cloned).not.toBe(layer)
    expect(cloned.layout).not.toBe(layer.layout)
    expect(cloned.layout.cuts).not.toBe(layer.layout.cuts)
    expect(cloned.layout.shapeRect).not.toBe(layer.layout.shapeRect)
    expect(cloned.layout.customMask).not.toBe(layer.layout.customMask)
    expect(cloned.panes[0]).not.toBe(layer.panes[0])
    expect(cloned.panes[0].effect).not.toBe(layer.panes[0].effect)
    expect(cloned.panes[0].effect?.params).not.toBe(layer.panes[0].effect?.params)
    expect(cloned.layout.shapeRect).toEqual(shapeRect)
    expect(cloned.panes[0].effect?.seed).toBe(123)
  })

  it('serializa una capa sin imagen y conserva su configuración', async () => {
    const layer = createLiveLayer()
    const document = await serializeProject('Proyecto', createCanvas(), [layer])
    const serialized = document.layers[0]

    expect(document.type).toBe('LAB')
    expect(document.name).toBe('Proyecto')
    expect(serialized.source).toBeNull()
    expect(serialized.layout.shape).toBe('circle')
    expect(serialized.layout.shapeMode).toBe('outside-in')
    expect(serialized.layout.shapeFade).toBe(0.4)
    expect(serialized.layout.shapeRect).toEqual(shapeRect)
    expect(serialized.layout.shapeRect).not.toBe(layer.layout.shapeRect)
    expect(serialized.layout.customMask).toEqual(customMask)
    expect(serialized.layout.customMask).not.toBe(layer.layout.customMask)
    expect(serialized.panes[0].effect?.seed).toBe(123)
  })

  it('hidrata un documento sin imagen y copia sus estructuras', async () => {
    const document = createProjectDocument({
      layers: [
        createLayerDocument({
          layout: createLayout({
            count: 2,
            orientation: 'shape',
            cuts: [0.4],
            shape: 'star',
            shapeRect: { ...shapeRect },
            shapeMode: 'inside-out',
            shapeFade: 0.7,
          }),
        }),
      ],
    })

    const hydrated = await hydrateProject(document)
    const layer = hydrated.layers[0]

    expect(hydrated.canvas).toEqual(document.canvas)
    expect(layer.source).toBeNull()
    expect(layer.layout.shape).toBe('star')
    expect(layer.layout.shapeMode).toBe('inside-out')
    expect(layer.layout.shapeFade).toBe(0.7)
    expect(layer.layout.shapeRect).toEqual(shapeRect)
    expect(layer.layout.cuts).toEqual([0.4])
    expect(layer.layout.cuts).not.toBe(document.layers[0].layout.cuts)
  })
})
