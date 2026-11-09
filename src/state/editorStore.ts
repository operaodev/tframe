/** Estado global del editor: proyecto, capas, paneles y acciones. */
import { create } from 'zustand'
import type {
  BackgroundConfig,
  DiagonalDirection,
  EffectId,
  Language,
  LayerSource,
  LayerState,
  LayoutOrientation,
  PresetId,
  ProjectCanvas,
  SelectionKind,
  ShapeComposition,
  ShapeKind,
  ShapeMask,
  TerminalEffect,
} from '@/lib/types'
import {
  FILTER_CHARSET,
  applyPreset,
  createDefaultEffect,
  defaultColumnsFor,
  defaultPaletteForEffect,
  defaultPaletteIdForEffect,
  defaultParamsFor,
  palettesForEffect,
} from '@/lib/ascii/presets'
import { createId, randomSeed } from '@/lib/random'
import { createBackgroundImage, DEFAULT_BACKGROUND } from '@/lib/background'
import { clampCut, clampPaneCount, createShapeRect, equalCuts } from '@/lib/layout/layout'
import { DEFAULT_SHAPE_FADE } from '@/lib/layout/shapeFade'
import {
  INITIAL_CANVAS,
  createLayer,
  layerForPane,
  paneName,
  resolveMaskPanes,
  selectedVisiblePane,
  shapeAspectFor,
  updateLayerIn,
} from '@/state/editor/helpers'

function readLanguage(): Language {
  if (typeof window === 'undefined') return 'es'
  const stored =
    window.localStorage.getItem('tframe-language') ??
    window.localStorage.getItem('termframe-language')
  return stored === 'en' ? 'en' : 'es'
}

let backgroundRequest = 0

const initialLayer = createLayer(INITIAL_CANVAS, 'Capa 1')

interface EditorClipboard {
  effect: TerminalEffect | null
  opacity: number
  sourceIndex: number
}

interface EditorState {
  language: Language
  projectId: string | null
  projectName: string
  projectType: 'LAB'
  canUndo: boolean
  canRedo: boolean
  canvas: ProjectCanvas
  layers: LayerState[]
  selectedLayerId: string
  selectedPaneId: string
  selection: SelectionKind
  zoom: number
  autoFit: boolean
  clipboard: EditorClipboard | null
  playing: boolean
  fps: number
  exportOpen: boolean

  setLanguage: (language: Language) => void
  newProject: (projectId?: string) => void
  hydrateProject: (
    projectId: string,
    name: string,
    canvas: ProjectCanvas,
    layers: LayerState[],
  ) => void
  setProjectName: (name: string) => void
  setHistoryFlags: (canUndo: boolean, canRedo: boolean) => void
  loadImage: (file: File, layerId?: string) => Promise<void>
  setBackground: (config: BackgroundConfig, layerId?: string) => Promise<void>
  setCanvasSize: (width: number, height: number) => void
  setCanvasOpacity: (opacity: number) => void
  setZoom: (zoom: number, autoFit?: boolean) => void
  setAutoFit: (autoFit: boolean) => void
  addLayer: (kind?: 'empty' | 'color' | 'gradient') => Promise<string>
  addImageLayer: (file: File) => Promise<void>
  duplicateLayer: (layerId: string) => void
  removeLayer: (layerId: string) => void
  moveLayer: (layerId: string, direction: -1 | 1) => void
  reorderLayer: (sourceId: string, targetId: string) => void
  selectLayer: (layerId: string) => void
  updateLayer: (layerId: string, patch: Partial<LayerState>) => void
  setLayerOpacity: (layerId: string, opacity: number) => void
  setLayerVisible: (layerId: string, visible: boolean) => void
  setLayerName: (layerId: string, name: string) => void
  setLayerTransform: (
    layerId: string,
    patch: Partial<
      Pick<
        LayerState,
        'x' | 'y' | 'width' | 'height' | 'lockAspect' | 'widthUnit' | 'heightUnit'
      >
    >,
  ) => void
  setLayerBackgroundOpacity: (layerId: string, opacity: number) => void
  clearLayerSource: (layerId: string) => void
  setPaneCount: (count: number) => void
  setShapeKind: (shape: ShapeKind) => void
  setCustomMask: (mask: ShapeMask) => void
  setShapeMode: (mode: ShapeComposition) => void
  setShapeFade: (fade: number) => void
  resetShapeFade: () => void
  setShapeRect: (rect: { x: number; y: number; w: number; h: number }) => void
  resetShapeRect: () => void
  setOrientation: (orientation: LayoutOrientation) => void
  setDiagonalDirection: (direction: DiagonalDirection) => void
  updateCut: (index: number, value: number) => void
  resetDistribution: () => void
  selectPane: (paneId: string) => void
  updateEffect: (paneId: string, patch: Partial<TerminalEffect>) => void
  setPaneFilter: (paneId: string, filter: EffectId | 'none') => void
  setEffectSeed: (paneId: string, seed?: number) => void
  applyPresetToPane: (paneId: string, presetId: PresetId) => void
  activatePane: (paneId: string, presetId?: PresetId, filter?: EffectId) => void
  resetPaneSettings: (paneId: string) => void
  clearPane: (paneId: string) => void
  setPaneOpacity: (paneId: string, opacity: number) => void
  copyPane: (paneId: string) => void
  pastePane: (paneId: string) => void
  swapPaneEffects: (sourceId: string, targetId: string) => void
  setPlaying: (playing: boolean) => void
  setFps: (fps: number) => void
  setExportOpen: (open: boolean) => void
}

function selectedLayer(state: EditorState): LayerState {
  return (
    state.layers.find((layer) => layer.id === state.selectedLayerId) ?? state.layers[0]
  )
}

export const useEditorStore = create<EditorState>((set, get) => ({
  language: readLanguage(),
  projectId: null,
  projectName: 'Proyecto sin título',
  projectType: 'LAB',
  canUndo: false,
  canRedo: false,
  canvas: INITIAL_CANVAS,
  layers: [initialLayer],
  selectedLayerId: initialLayer.id,
  selectedPaneId: initialLayer.selectedPaneId,
  selection: 'pane',
  zoom: 0.5,
  autoFit: true,
  clipboard: null,
  playing: true,
  fps: 20,
  exportOpen: false,

  setLanguage: (language) => {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem('tframe-language', language)
    }
    set({ language })
  },

  newProject: (projectId) => {
    const layer = createLayer(INITIAL_CANVAS, 'Capa 1')
    set({
      projectId: projectId ?? null,
      projectName: 'Proyecto sin título',
      projectType: 'LAB',
      canvas: { ...INITIAL_CANVAS },
      layers: [layer],
      selectedLayerId: layer.id,
      selectedPaneId: layer.selectedPaneId,
      selection: 'pane',
      zoom: 0.5,
      autoFit: true,
      clipboard: null,
      canUndo: false,
      canRedo: false,
    })
  },

  hydrateProject: (projectId, name, canvas, layers) => {
    const first = layers[0]
    set({
      projectId,
      projectName: name,
      projectType: 'LAB',
      canvas: { ...canvas },
      layers,
      selectedLayerId: first.id,
      selectedPaneId: first.selectedPaneId,
      selection: 'pane',
      zoom: 0.5,
      autoFit: true,
      clipboard: null,
      canUndo: false,
      canRedo: false,
    })
  },

  setProjectName: (name) => set({ projectName: name }),

  setHistoryFlags: (canUndo, canRedo) => set({ canUndo, canRedo }),

  loadImage: async (file, layerId) => {
    const url = URL.createObjectURL(file)
    const image = new Image()
    image.decoding = 'async'
    image.src = url
    try {
      await image.decode()
    } catch (error) {
      URL.revokeObjectURL(url)
      throw error
    }

    const state = get()
    const targetId = layerId ?? state.selectedLayerId
    const target = state.layers.find((layer) => layer.id === targetId) ?? state.layers[0]
    const previousUrl = target.source?.url
    if (previousUrl?.startsWith('blob:')) URL.revokeObjectURL(previousUrl)
    backgroundRequest += 1

    const source: LayerSource = {
      kind: 'image',
      image,
      url,
      name: file.name,
      width: image.naturalWidth,
      height: image.naturalHeight,
      background: null,
    }

    set({
      layers: updateLayerIn(state.layers, target.id, (layer) => ({
        ...layer,
        source,
      })),
      selectedLayerId: target.id,
      selectedPaneId: target.selectedPaneId,
    })
  },

  setBackground: async (config, layerId) => {
    const request = (backgroundRequest += 1)
    const state = get()
    const targetId = layerId ?? state.selectedLayerId
    const target = state.layers.find((layer) => layer.id === targetId) ?? state.layers[0]

    let sourceImage: { image: HTMLImageElement; url: string }
    try {
      sourceImage = await createBackgroundImage(config)
    } catch {
      return
    }
    if (request !== backgroundRequest) return

    const current = get()
    const currentLayer =
      current.layers.find((layer) => layer.id === target.id) ?? current.layers[0]
    const previousUrl = currentLayer.source?.url
    if (previousUrl?.startsWith('blob:')) URL.revokeObjectURL(previousUrl)

    const source: LayerSource = {
      kind: 'background',
      image: sourceImage.image,
      url: sourceImage.url,
      name: null,
      width: sourceImage.image.naturalWidth,
      height: sourceImage.image.naturalHeight,
      background: config,
    }

    set({
      layers: updateLayerIn(current.layers, target.id, (layer) => ({
        ...layer,
        source,
      })),
      selectedLayerId: target.id,
      selectedPaneId: target.selectedPaneId,
    })
  },

  setCanvasSize: (width, height) => {
    const nextWidth = Math.max(160, Math.round(width))
    const nextHeight = Math.max(160, Math.round(height))
    const current = get().canvas
    if (nextWidth === current.width && nextHeight === current.height) return

    set({
      canvas: { ...current, width: nextWidth, height: nextHeight },
    })
  },

  setCanvasOpacity: (opacity) => {
    set({
      canvas: {
        ...get().canvas,
        opacity: Math.max(0, Math.min(1, opacity)),
      },
    })
  },

  setZoom: (zoom, autoFit = false) => {
    set({
      zoom: Math.max(0.1, Math.min(4, zoom)),
      autoFit,
    })
  },

  setAutoFit: (autoFit) => set({ autoFit }),

  addLayer: async (kind = 'empty') => {
    const state = get()
    const canvas = state.canvas
    const layer = createLayer(canvas, `Capa ${state.layers.length + 1}`)
    layer.x = 0
    layer.y = 0
    layer.width = canvas.width
    layer.height = canvas.height

    set({
      layers: [...state.layers, layer],
      selectedLayerId: layer.id,
      selectedPaneId: layer.selectedPaneId,
      selection: 'layer',
    })

    if (kind === 'color' || kind === 'gradient') {
      await get().setBackground({ ...DEFAULT_BACKGROUND, kind }, layer.id)
      set({
        selectedLayerId: layer.id,
        selection: 'layer',
      })
    }
    return layer.id
  },

  addImageLayer: async (file) => {
    const layerId = await get().addLayer('empty')
    await get().loadImage(file, layerId)
  },

  duplicateLayer: (layerId) => {
    const state = get()
    const source = state.layers.find((layer) => layer.id === layerId)
    if (!source) return
    const panes = source.panes.map((pane) => ({
      ...pane,
      id: createId('pane'),
      effect: pane.effect ? { ...pane.effect, params: { ...pane.effect.params } } : null,
    }))
    const duplicate: LayerState = {
      ...source,
      id: createId('layer'),
      name: `${source.name} copia`,
      x: source.x + 24,
      y: source.y + 24,
      panes,
      layout: {
        ...source.layout,
        cuts: [...source.layout.cuts],
      },
      selectedPaneId: panes[0]?.id ?? '',
    }
    set({
      layers: [...state.layers, duplicate],
      selectedLayerId: duplicate.id,
      selectedPaneId: duplicate.selectedPaneId,
      selection: 'layer',
    })
  },

  removeLayer: (layerId) => {
    const state = get()
    if (state.layers.length <= 1) return
    const index = state.layers.findIndex((layer) => layer.id === layerId)
    if (index < 0) return
    const layers = state.layers.filter((layer) => layer.id !== layerId)
    const fallback = layers[Math.min(index, layers.length - 1)]
    set({
      layers,
      selectedLayerId: fallback.id,
      selectedPaneId: fallback.selectedPaneId,
      selection: 'layer',
    })
  },

  moveLayer: (layerId, direction) => {
    const layers = [...get().layers]
    const index = layers.findIndex((layer) => layer.id === layerId)
    const target = index + direction
    if (index < 0 || target < 0 || target >= layers.length) return
    const [layer] = layers.splice(index, 1)
    layers.splice(target, 0, layer)
    set({ layers })
  },

  reorderLayer: (sourceId, targetId) => {
    if (sourceId === targetId) return
    const layers = [...get().layers]
    const sourceIndex = layers.findIndex((layer) => layer.id === sourceId)
    const targetIndex = layers.findIndex((layer) => layer.id === targetId)
    if (sourceIndex < 0 || targetIndex < 0) return
    const [layer] = layers.splice(sourceIndex, 1)
    layers.splice(targetIndex, 0, layer)
    set({ layers })
  },

  selectLayer: (layerId) => {
    const layer = get().layers.find((item) => item.id === layerId)
    if (!layer) return
    set({
      selectedLayerId: layerId,
      selectedPaneId: layer.selectedPaneId,
      selection: 'layer',
    })
  },

  updateLayer: (layerId, patch) => {
    set({
      layers: updateLayerIn(get().layers, layerId, (layer) => ({
        ...layer,
        ...patch,
      })),
    })
  },

  setLayerOpacity: (layerId, opacity) => {
    set({
      layers: updateLayerIn(get().layers, layerId, (layer) => ({
        ...layer,
        opacity: Math.max(0, Math.min(1, opacity)),
      })),
    })
  },

  setLayerVisible: (layerId, visible) => {
    set({
      layers: updateLayerIn(get().layers, layerId, (layer) => ({
        ...layer,
        visible,
      })),
    })
  },

  setLayerName: (layerId, name) => {
    set({
      layers: updateLayerIn(get().layers, layerId, (layer) => ({
        ...layer,
        name,
      })),
    })
  },

  setLayerTransform: (layerId, patch) => {
    set({
      layers: updateLayerIn(get().layers, layerId, (layer) => ({
        ...layer,
        ...patch,
        width: Math.max(40, patch.width ?? layer.width),
        height: Math.max(40, patch.height ?? layer.height),
      })),
    })
  },

  setLayerBackgroundOpacity: (layerId, opacity) => {
    set({
      layers: updateLayerIn(get().layers, layerId, (layer) => ({
        ...layer,
        backgroundOpacity: Math.max(0, Math.min(1, opacity)),
      })),
    })
  },

  clearLayerSource: (layerId) => {
    set({
      layers: updateLayerIn(get().layers, layerId, (layer) => ({
        ...layer,
        source: null,
        backgroundOpacity: 1,
      })),
    })
  },

  setPaneCount: (count) => {
    const state = get()
    const layer = selectedLayer(state)
    const nextCount = clampPaneCount(count)
    const selectedPaneId = selectedVisiblePane(
      layer.panes,
      nextCount,
      state.selectedPaneId,
    )
    const leavingShape = layer.layout.orientation === 'shape'
    const orientation = leavingShape ? 'vertical' : layer.layout.orientation
    set({
      layers: updateLayerIn(state.layers, layer.id, (item) => ({
        ...item,
        panes: leavingShape ? resolveMaskPanes(item.panes) : item.panes,
        layout: {
          ...item.layout,
          orientation,
          count: nextCount,
          cuts: equalCuts(nextCount),
          shapeMode: leavingShape ? 'independent' : item.layout.shapeMode,
        },
        selectedPaneId,
      })),
      selectedPaneId,
      selection: nextCount === 0 ? 'layer' : 'pane',
    })
  },

  setShapeKind: (shape) => {
    const state = get()
    const layer = selectedLayer(state)
    if (shape === 'custom' && !layer.layout.customMask) return
    const enteringShape = layer.layout.orientation !== 'shape'
    const previousShape = layer.layout.shape
    const targetAspect =
      shape === 'custom' && layer.layout.customMask
        ? layer.layout.customMask.width / Math.max(1, layer.layout.customMask.height)
        : 1
    set({
      layers: updateLayerIn(state.layers, layer.id, (item) => {
        const resetRect =
          enteringShape ||
          !item.layout.shapeRect ||
          (shape === 'custom' && previousShape !== 'custom') ||
          (shape !== 'custom' && previousShape === 'custom')
        return {
          ...item,
          layout: {
            ...item.layout,
            orientation: 'shape',
            shape,
            shapeRect: resetRect
              ? createShapeRect(item.width, item.height, targetAspect)
              : item.layout.shapeRect,
            shapeMode: enteringShape
              ? 'independent'
              : (item.layout.shapeMode ?? 'independent'),
            shapeFade: item.layout.shapeFade ?? DEFAULT_SHAPE_FADE,
            count: 2,
            cuts: equalCuts(2),
          },
          selectedPaneId: item.panes[0]?.id ?? item.selectedPaneId,
        }
      }),
      selectedPaneId: layer.panes[0]?.id ?? state.selectedPaneId,
      selection: 'pane',
    })
  },

  setCustomMask: (mask) => {
    const state = get()
    const layer = selectedLayer(state)
    const aspect = mask.width / Math.max(1, mask.height)
    set({
      layers: updateLayerIn(state.layers, layer.id, (item) => ({
        ...item,
        layout: {
          ...item.layout,
          orientation: 'shape',
          shape: 'custom',
          customMask: mask,
          shapeRect: createShapeRect(item.width, item.height, aspect),
          shapeMode:
            item.layout.orientation === 'shape'
              ? (item.layout.shapeMode ?? 'independent')
              : 'independent',
          shapeFade: item.layout.shapeFade ?? DEFAULT_SHAPE_FADE,
          count: 2,
          cuts: equalCuts(2),
        },
        selectedPaneId: item.panes[0]?.id ?? item.selectedPaneId,
      })),
      selectedPaneId: layer.panes[0]?.id ?? state.selectedPaneId,
      selection: 'pane',
    })
  },

  setShapeRect: (rect) => {
    const state = get()
    const layer = selectedLayer(state)
    const width = Math.max(0.08, Math.min(1, rect.w))
    const height = Math.max(0.08, Math.min(1, rect.h))
    const x = Math.max(0, Math.min(1 - width, rect.x))
    const y = Math.max(0, Math.min(1 - height, rect.y))
    set({
      layers: updateLayerIn(state.layers, layer.id, (item) => ({
        ...item,
        layout: {
          ...item.layout,
          shapeRect: { x, y, w: width, h: height },
        },
      })),
    })
  },

  setShapeMode: (mode) => {
    const state = get()
    const layer = selectedLayer(state)
    const firstPaneId = layer.panes[0]?.id
    set({
      layers: updateLayerIn(state.layers, layer.id, (item) => {
        let panes = item.panes
        if (mode !== 'independent') {
          const first = item.panes[0]
          const second = item.panes[1]
          const sourceEffect =
            first?.effect && first.effect.filter !== 'mask'
              ? first.effect
              : second?.effect && second.effect.filter !== 'mask'
                ? second.effect
                : null
          panes = item.panes.map((pane, index) => {
            if (index !== 0) return pane
            if (pane.effect && pane.effect.filter !== 'mask') return pane
            return {
              ...pane,
              effect: sourceEffect
                ? { ...sourceEffect, params: { ...sourceEffect.params } }
                : null,
            }
          })
        }
        return {
          ...item,
          panes,
          layout: {
            ...item.layout,
            orientation: 'shape',
            shapeMode: mode,
            shapeFade: item.layout.shapeFade ?? DEFAULT_SHAPE_FADE,
            count: 2,
            cuts: equalCuts(2),
          },
          selectedPaneId:
            mode !== 'independent'
              ? (item.panes[0]?.id ?? item.selectedPaneId)
              : item.selectedPaneId,
        }
      }),
      ...(mode !== 'independent' && firstPaneId
        ? { selectedPaneId: firstPaneId, selection: 'pane' as const }
        : {}),
    })
  },

  setShapeFade: (fade) => {
    const state = get()
    const layer = selectedLayer(state)
    set({
      layers: updateLayerIn(state.layers, layer.id, (item) => ({
        ...item,
        layout: {
          ...item.layout,
          shapeFade: Math.max(0, Math.min(1, fade)),
        },
      })),
    })
  },

  resetShapeFade: () => {
    const state = get()
    const layer = selectedLayer(state)
    set({
      layers: updateLayerIn(state.layers, layer.id, (item) => ({
        ...item,
        layout: {
          ...item.layout,
          shapeFade: DEFAULT_SHAPE_FADE,
        },
      })),
    })
  },

  resetShapeRect: () => {
    const state = get()
    const layer = selectedLayer(state)
    set({
      layers: updateLayerIn(state.layers, layer.id, (item) => ({
        ...item,
        layout: {
          ...item.layout,
          shapeRect: createShapeRect(
            item.width,
            item.height,
            shapeAspectFor(item.layout),
          ),
        },
      })),
    })
  },

  setOrientation: (orientation) => {
    const state = get()
    const layer = selectedLayer(state)
    const leavingShape = layer.layout.orientation === 'shape' && orientation !== 'shape'
    set({
      layers: updateLayerIn(state.layers, layer.id, (item) => ({
        ...item,
        panes: leavingShape ? resolveMaskPanes(item.panes) : item.panes,
        layout: {
          ...item.layout,
          orientation,
          cuts: equalCuts(item.layout.count),
          shapeMode: leavingShape ? 'independent' : item.layout.shapeMode,
        },
      })),
    })
  },

  setDiagonalDirection: (direction) => {
    const state = get()
    const layer = selectedLayer(state)
    set({
      layers: updateLayerIn(state.layers, layer.id, (item) => ({
        ...item,
        layout: { ...item.layout, diagonalDirection: direction },
      })),
    })
  },

  updateCut: (index, value) => {
    const state = get()
    const layer = selectedLayer(state)
    set({
      layers: updateLayerIn(state.layers, layer.id, (item) => ({
        ...item,
        layout: {
          ...item.layout,
          cuts: clampCut(item.layout.cuts, index, value),
        },
      })),
    })
  },

  resetDistribution: () => {
    const state = get()
    const layer = selectedLayer(state)
    set({
      layers: updateLayerIn(state.layers, layer.id, (item) => ({
        ...item,
        layout: {
          ...item.layout,
          cuts: equalCuts(item.layout.count),
        },
      })),
    })
  },

  selectPane: (paneId) => {
    const state = get()
    const layer = layerForPane(state.layers, paneId)
    if (!layer) return
    set({
      selectedLayerId: layer.id,
      selectedPaneId: paneId,
      selection: 'pane',
      layers: updateLayerIn(state.layers, layer.id, (item) => ({
        ...item,
        selectedPaneId: paneId,
      })),
    })
  },

  updateEffect: (paneId, patch) => {
    set({
      layers: get().layers.map((layer) => ({
        ...layer,
        panes: layer.panes.map((pane) =>
          pane.id === paneId && pane.effect
            ? { ...pane, effect: { ...pane.effect, ...patch } }
            : pane,
        ),
      })),
    })
  },

  setPaneFilter: (paneId, filter) => {
    if (filter === 'none') {
      set({
        layers: get().layers.map((layer) => ({
          ...layer,
          panes: layer.panes.map((pane) =>
            pane.id === paneId ? { ...pane, effect: null } : pane,
          ),
        })),
      })
      return
    }

    set({
      layers: get().layers.map((layer) => ({
        ...layer,
        panes: layer.panes.map((pane, index) => {
          if (pane.id !== paneId) return pane
          if (!pane.effect) {
            return {
              ...pane,
              effect: createDefaultEffect(
                paneName(index),
                defaultPaletteIdForEffect(filter) ?? undefined,
                randomSeed(),
                filter,
              ),
            }
          }
          const targetPalettes = palettesForEffect(filter)
          const presetBelongs = targetPalettes.some(
            (palette) => palette.id === pane.effect?.preset,
          )
          const palette = presetBelongs ? null : defaultPaletteForEffect(filter)
          return {
            ...pane,
            effect: {
              ...pane.effect,
              filter,
              charset: FILTER_CHARSET[filter],
              columns: defaultColumnsFor(filter),
              params: {
                ...defaultParamsFor(filter),
                ...pane.effect.params,
              },
              ...(palette
                ? {
                    preset: palette.id,
                    fg: palette.fg,
                    bg: palette.bg,
                    accent: palette.accent,
                  }
                : {}),
            },
          }
        }),
      })),
    })
  },

  setEffectSeed: (paneId, seed = randomSeed()) => {
    set({
      layers: get().layers.map((layer) => ({
        ...layer,
        panes: layer.panes.map((pane) =>
          pane.id === paneId && pane.effect
            ? { ...pane, effect: { ...pane.effect, seed } }
            : pane,
        ),
      })),
    })
  },

  applyPresetToPane: (paneId, presetId) => {
    set({
      layers: get().layers.map((layer) => ({
        ...layer,
        panes: layer.panes.map((pane) => {
          if (pane.id !== paneId) return pane
          if (!pane.effect) return pane
          return { ...pane, effect: applyPreset(pane.effect, presetId) }
        }),
      })),
    })
  },

  activatePane: (paneId, presetId, filter = 'matrix') => {
    set({
      layers: get().layers.map((layer) => ({
        ...layer,
        panes: layer.panes.map((pane, index) =>
          pane.id === paneId
            ? {
                ...pane,
                effect: createDefaultEffect(
                  paneName(index),
                  presetId,
                  randomSeed(),
                  filter,
                ),
              }
            : pane,
        ),
      })),
    })
  },

  resetPaneSettings: (paneId) => {
    set({
      layers: get().layers.map((layer) => ({
        ...layer,
        panes: layer.panes.map((pane) => {
          if (pane.id !== paneId || !pane.effect) return pane
          const filter = pane.effect.filter
          return {
            ...pane,
            opacity: 1,
            effect: createDefaultEffect(
              pane.effect.name,
              defaultPaletteIdForEffect(filter) ?? undefined,
              pane.effect.seed,
              filter,
            ),
          }
        }),
      })),
    })
  },

  clearPane: (paneId) => {
    set({
      layers: get().layers.map((layer) => ({
        ...layer,
        panes: layer.panes.map((pane) =>
          pane.id === paneId ? { ...pane, effect: null } : pane,
        ),
      })),
    })
  },

  setPaneOpacity: (paneId, opacity) => {
    set({
      layers: get().layers.map((layer) => ({
        ...layer,
        panes: layer.panes.map((pane) =>
          pane.id === paneId
            ? { ...pane, opacity: Math.max(0, Math.min(1, opacity)) }
            : pane,
        ),
      })),
    })
  },

  copyPane: (paneId) => {
    const layers = get().layers
    const flat = layers.flatMap((layer) =>
      layer.panes.map((pane, index) => ({ pane, index, layerId: layer.id })),
    )
    const foundIndex = flat.findIndex((item) => item.pane.id === paneId)
    if (foundIndex < 0) return
    const found = flat[foundIndex]
    set({
      clipboard: {
        effect: found.pane.effect ? { ...found.pane.effect } : null,
        opacity: found.pane.opacity,
        sourceIndex: found.index,
      },
    })
  },

  pastePane: (paneId) => {
    const clipboard = get().clipboard
    if (!clipboard) return
    set({
      layers: get().layers.map((layer) => ({
        ...layer,
        panes: layer.panes.map((pane, index) =>
          pane.id === paneId
            ? {
                ...pane,
                effect: clipboard.effect
                  ? { ...clipboard.effect, name: paneName(index) }
                  : null,
                opacity: clipboard.opacity,
              }
            : pane,
        ),
      })),
    })
  },

  swapPaneEffects: (sourceId, targetId) => {
    if (sourceId === targetId) return
    const layers = [...get().layers]
    const sourceLayerIndex = layers.findIndex((layer) =>
      layer.panes.some((pane) => pane.id === sourceId),
    )
    const targetLayerIndex = layers.findIndex((layer) =>
      layer.panes.some((pane) => pane.id === targetId),
    )
    if (
      sourceLayerIndex < 0 ||
      targetLayerIndex < 0 ||
      sourceLayerIndex !== targetLayerIndex
    ) {
      return
    }
    const layer = layers[sourceLayerIndex]
    const sourceIndex = layer.panes.findIndex((pane) => pane.id === sourceId)
    const targetIndex = layer.panes.findIndex((pane) => pane.id === targetId)
    if (sourceIndex < 0 || targetIndex < 0) return
    const panes = [...layer.panes]
    const sourceEffect = panes[sourceIndex].effect
    const sourceOpacity = panes[sourceIndex].opacity
    panes[sourceIndex] = {
      ...panes[sourceIndex],
      effect: panes[targetIndex].effect,
      opacity: panes[targetIndex].opacity,
    }
    panes[targetIndex] = {
      ...panes[targetIndex],
      effect: sourceEffect,
      opacity: sourceOpacity,
    }
    layers[sourceLayerIndex] = { ...layer, panes }
    set({ layers, selectedPaneId: targetId, selection: 'pane' })
  },

  setPlaying: (playing) => set({ playing }),

  setFps: (fps) => set({ fps: Math.max(8, Math.min(30, fps)) }),

  setExportOpen: (open) => set({ exportOpen: open }),
}))
