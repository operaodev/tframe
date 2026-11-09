/** Estado global del editor: frame raíz, capas y acciones. */
import { create } from 'zustand'
import type {
  BackgroundConfig,
  CanvasElement,
  DiagonalDirection,
  EffectId,
  ElementStyle,
  ElementText,
  Language,
  LayerMask,
  LayerPaneOrientation,
  LayerSource,
  PresetId,
  ProjectCanvas,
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
import { createBackgroundImage, DEFAULT_BACKGROUND } from '@/lib/background'
import { randomSeed } from '@/lib/random'
import { clampCut, clampPaneCount, equalCuts } from '@/lib/layout/layout'
import { loadShapeMaskFromFile } from '@/lib/layout/maskShape'
import {
  DEFAULT_LAYER_MASK,
  FILL_LAYER_STYLE,
  createCanvasElement,
  createElementText,
  createRootFrame,
  duplicateElementWithNewIds,
  findElement,
  findElementParent,
  insertElement,
  moveElementInTree,
  removeElement,
  updateElementIn,
} from '@/lib/elements'

export const INITIAL_CANVAS: ProjectCanvas = {
  width: 1600,
  height: 900,
  opacity: 1,
}

type ElementKindToAdd = 'image' | 'empty' | 'text' | 'color' | 'gradient'

interface EditorState {
  language: Language
  projectId: string | null
  projectName: string
  projectType: 'LAB'
  canUndo: boolean
  canRedo: boolean
  canvas: ProjectCanvas
  frame: CanvasElement
  selectedElementId: string
  zoom: number
  autoFit: boolean
  playing: boolean
  fps: number

  setLanguage: (language: Language) => void
  newProject: (projectId?: string) => void
  hydrateProject: (
    projectId: string,
    name: string,
    canvas: ProjectCanvas,
    frame: CanvasElement,
  ) => void
  setProjectName: (name: string) => void
  setHistoryFlags: (canUndo: boolean, canRedo: boolean) => void

  setCanvasSize: (width: number, height: number) => void
  setCanvasOpacity: (opacity: number) => void
  setZoom: (zoom: number, autoFit?: boolean) => void
  setAutoFit: (autoFit: boolean) => void

  selectElement: (elementId: string) => void
  addElement: (kind?: ElementKindToAdd) => Promise<string>
  addImageLayer: (file: File) => Promise<void>
  duplicateElement: (elementId: string) => void
  removeElement: (elementId: string) => void
  moveElement: (elementId: string, direction: -1 | 1) => void
  setElementName: (elementId: string, name: string) => void
  setElementVisible: (elementId: string, visible: boolean) => void
  setElementOpacity: (elementId: string, opacity: number) => void
  updateElementStyle: (elementId: string, patch: Partial<ElementStyle>) => void
  distributeChildren: (elementId: string) => void
  setLayerPaneCount: (elementId: string, count: number) => void
  setLayerOrientation: (elementId: string, orientation: LayerPaneOrientation) => void
  setLayerDiagonalDirection: (elementId: string, direction: DiagonalDirection) => void
  setLayerCut: (elementId: string, index: number, value: number) => void
  resetLayerLayout: (elementId: string) => void
  setLayerMask: (elementId: string, patch: Partial<LayerMask>) => void
  resetLayerMaskRect: (elementId: string) => void
  loadLayerMask: (elementId: string, file: File) => Promise<void>
  updateElementText: (elementId: string, patch: Partial<ElementText>) => void
  loadImage: (file: File, elementId?: string) => Promise<void>
  setBackground: (config: BackgroundConfig, elementId?: string) => Promise<void>
  setElementBackgroundOpacity: (elementId: string, opacity: number) => void
  clearElementSource: (elementId: string) => void

  updateEffect: (elementId: string, patch: Partial<TerminalEffect>) => void
  setElementFilter: (elementId: string, filter: EffectId | 'none') => void
  setEffectSeed: (elementId: string, seed?: number) => void
  applyPresetToElement: (elementId: string, presetId: PresetId) => void
  resetElementSettings: (elementId: string) => void
  clearElementEffect: (elementId: string) => void

  setPlaying: (playing: boolean) => void
  setFps: (fps: number) => void
}

function readLanguage(): Language {
  if (typeof window === 'undefined') return 'es'
  const stored =
    window.localStorage.getItem('tframe-language') ??
    window.localStorage.getItem('termframe-language')
  return stored === 'en' ? 'en' : 'es'
}

function createInitialFrame(canvas: ProjectCanvas): {
  frame: CanvasElement
  selectedId: string
} {
  const frame = createRootFrame(canvas)
  const layer = createCanvasElement('layer', 'Capa 1', FILL_LAYER_STYLE)
  frame.children = [layer]
  return { frame, selectedId: layer.id }
}

async function loadImageSource(file: File): Promise<LayerSource> {
  const url = URL.createObjectURL(file)
  const image = new Image()
  image.decoding = 'async'
  image.src = url
  await image.decode()
  return {
    kind: 'image',
    image,
    url,
    name: file.name,
    width: image.naturalWidth,
    height: image.naturalHeight,
    background: null,
  }
}

async function createBackgroundSource(config: BackgroundConfig): Promise<LayerSource> {
  const generated = await createBackgroundImage(config)
  return {
    kind: 'background',
    image: generated.image,
    url: generated.url,
    name: null,
    width: generated.image.naturalWidth,
    height: generated.image.naturalHeight,
    background: config,
  }
}

const initial = createInitialFrame(INITIAL_CANVAS)

export const useEditorStore = create<EditorState>((set, get) => ({
  language: readLanguage(),
  projectId: null,
  projectName: 'Proyecto sin título',
  projectType: 'LAB',
  canUndo: false,
  canRedo: false,
  canvas: INITIAL_CANVAS,
  frame: initial.frame,
  selectedElementId: initial.selectedId,
  zoom: 0.5,
  autoFit: true,
  playing: true,
  fps: 20,

  setLanguage: (language) => {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem('tframe-language', language)
    }
    set({ language })
  },

  newProject: (projectId) => {
    const { frame, selectedId } = createInitialFrame(INITIAL_CANVAS)
    set({
      projectId: projectId ?? null,
      projectName: 'Proyecto sin título',
      projectType: 'LAB',
      canvas: { ...INITIAL_CANVAS },
      frame,
      selectedElementId: selectedId,
      zoom: 0.5,
      autoFit: true,
      canUndo: false,
      canRedo: false,
    })
  },

  hydrateProject: (projectId, name, canvas, frame) => {
    const root: CanvasElement = {
      ...frame,
      style: {
        ...frame.style,
        width: canvas.width,
        height: canvas.height,
      },
    }
    set({
      projectId,
      projectName: name,
      projectType: 'LAB',
      canvas: { ...canvas },
      frame: root,
      selectedElementId: root.children[0]?.id ?? root.id,
      zoom: 0.5,
      autoFit: true,
      canUndo: false,
      canRedo: false,
    })
  },

  setProjectName: (name) => set({ projectName: name }),
  setHistoryFlags: (canUndo, canRedo) => set({ canUndo, canRedo }),

  setCanvasSize: (width, height) => {
    const state = get()
    const nextWidth = Math.max(64, Math.round(width))
    const nextHeight = Math.max(64, Math.round(height))
    set({
      canvas: { ...state.canvas, width: nextWidth, height: nextHeight },
      frame: updateElementIn(state.frame, state.frame.id, (frame) => ({
        ...frame,
        style: {
          ...frame.style,
          width: nextWidth,
          height: nextHeight,
        },
      })),
    })
  },

  setCanvasOpacity: (opacity) =>
    set({
      canvas: {
        ...get().canvas,
        opacity: Math.max(0, Math.min(1, opacity)),
      },
    }),

  setZoom: (zoom, autoFit = false) =>
    set({ zoom: Math.max(0.1, Math.min(4, zoom)), autoFit }),
  setAutoFit: (autoFit) => set({ autoFit }),

  selectElement: (elementId) => set({ selectedElementId: elementId }),

  addElement: async (kind = 'empty') => {
    const state = get()
    const parent = state.frame
    const isText = kind === 'text'
    const index = parent.children.length + 1
    const name = isText ? `Texto ${index}` : `Capa ${index}`
    const element = createCanvasElement(
      'layer',
      name,
      FILL_LAYER_STYLE,
      isText ? createElementText() : null,
    )
    if (isText) {
      element.style = { ...element.style, padding: 24 }
    }
    set({
      frame: insertElement(state.frame, parent.id, element),
      selectedElementId: element.id,
    })
    if (kind === 'color' || kind === 'gradient') {
      await get().setBackground(
        {
          ...DEFAULT_BACKGROUND,
          kind: kind === 'gradient' ? 'gradient' : 'color',
        },
        element.id,
      )
    }
    return element.id
  },

  addImageLayer: async (file) => {
    const id = await get().addElement('image')
    await get().loadImage(file, id)
  },

  duplicateElement: (elementId) => {
    const state = get()
    const source = findElement(state.frame, elementId)
    if (!source || source.kind === 'frame') return
    const parent = findElementParent(state.frame, elementId)
    if (!parent) return
    const duplicate = duplicateElementWithNewIds(source)
    set({
      frame: updateElementIn(state.frame, parent.id, (container) => {
        const index = container.children.findIndex((child) => child.id === elementId)
        const children = [...container.children]
        children.splice(index + 1, 0, duplicate)
        return { ...container, children }
      }),
      selectedElementId: duplicate.id,
    })
  },

  removeElement: (elementId) => {
    const state = get()
    if (elementId === state.frame.id) return
    const parent = findElementParent(state.frame, elementId)
    set({
      frame: removeElement(state.frame, elementId),
      selectedElementId: parent?.id ?? state.frame.id,
    })
  },

  moveElement: (elementId, direction) => {
    const state = get()
    if (elementId === state.frame.id) return
    set({ frame: moveElementInTree(state.frame, elementId, direction) })
  },

  setElementName: (elementId, name) => {
    set({
      frame: updateElementIn(get().frame, elementId, (element) => ({
        ...element,
        name,
      })),
    })
  },

  setElementVisible: (elementId, visible) => {
    set({
      frame: updateElementIn(get().frame, elementId, (element) => ({
        ...element,
        visible,
      })),
    })
  },

  setElementOpacity: (elementId, opacity) => {
    set({
      frame: updateElementIn(get().frame, elementId, (element) => ({
        ...element,
        opacity: Math.max(0, Math.min(1, opacity)),
      })),
    })
  },

  updateElementStyle: (elementId, patch) => {
    set({
      frame: updateElementIn(get().frame, elementId, (element) => ({
        ...element,
        style: {
          ...element.style,
          ...patch,
          minWidth: Math.max(0, patch.minWidth ?? element.style.minWidth),
          minHeight: Math.max(0, patch.minHeight ?? element.style.minHeight),
          width:
            patch.width === null
              ? null
              : patch.width === undefined
                ? element.style.width
                : Math.max(0, patch.width),
          height:
            patch.height === null
              ? null
              : patch.height === undefined
                ? element.style.height
                : Math.max(0, patch.height),
        },
      })),
    })
  },

  distributeChildren: (elementId) => {
    const state = get()
    const container = findElement(state.frame, elementId)
    if (!container) return
    const { display, flexDirection, gap, padding } = container.style
    if (display !== 'flex' && display !== 'grid') return
    const count = container.children.length
    if (count === 0) return
    const width =
      container.style.width ?? (container.kind === 'frame' ? state.canvas.width : 400)
    const height =
      container.style.height ?? (container.kind === 'frame' ? state.canvas.height : 300)
    set({
      frame: updateElementIn(state.frame, elementId, (element) => ({
        ...element,
        children: element.children.map((child) => {
          if (display === 'grid') {
            return {
              ...child,
              style: {
                ...child.style,
                position: 'relative',
                width: null,
                height: null,
                right: null,
                bottom: null,
              },
            }
          }
          if (flexDirection === 'row') {
            const available = Math.max(1, width - padding * 2 - gap * (count - 1))
            return {
              ...child,
              style: {
                ...child.style,
                position: 'relative',
                width: Math.max(1, Math.floor(available / count)),
                height: null,
                right: null,
                bottom: null,
              },
            }
          }
          const available = Math.max(1, height - padding * 2 - gap * (count - 1))
          return {
            ...child,
            style: {
              ...child.style,
              position: 'relative',
              width: null,
              height: Math.max(1, Math.floor(available / count)),
              right: null,
              bottom: null,
            },
          }
        }),
      })),
    })
  },

  setLayerPaneCount: (elementId, count) => {
    const next = clampPaneCount(count)
    set({
      frame: updateElementIn(get().frame, elementId, (element) => ({
        ...element,
        layout: {
          ...element.layout,
          count: next,
          cuts: equalCuts(next),
        },
      })),
    })
  },

  setLayerOrientation: (elementId, orientation) => {
    set({
      frame: updateElementIn(get().frame, elementId, (element) => ({
        ...element,
        layout: {
          ...element.layout,
          orientation,
          cuts: equalCuts(element.layout.count),
        },
      })),
    })
  },

  setLayerDiagonalDirection: (elementId, direction) => {
    set({
      frame: updateElementIn(get().frame, elementId, (element) => ({
        ...element,
        layout: { ...element.layout, diagonalDirection: direction },
      })),
    })
  },

  setLayerCut: (elementId, index, value) => {
    set({
      frame: updateElementIn(get().frame, elementId, (element) => ({
        ...element,
        layout: {
          ...element.layout,
          cuts: clampCut(element.layout.cuts, index, value),
        },
      })),
    })
  },

  resetLayerLayout: (elementId) => {
    set({
      frame: updateElementIn(get().frame, elementId, (element) => ({
        ...element,
        layout: {
          ...element.layout,
          cuts: equalCuts(element.layout.count),
        },
      })),
    })
  },

  setLayerMask: (elementId, patch) => {
    set({
      frame: updateElementIn(get().frame, elementId, (element) => {
        const mask: LayerMask = {
          ...(element.mask ?? DEFAULT_LAYER_MASK),
          ...patch,
        }
        if (patch.rect) {
          mask.rect = {
            x: Math.max(0, Math.min(1, patch.rect.x)),
            y: Math.max(0, Math.min(1, patch.rect.y)),
            w: Math.max(0.05, Math.min(1, patch.rect.w)),
            h: Math.max(0.05, Math.min(1, patch.rect.h)),
          }
        }
        return { ...element, mask }
      }),
    })
  },

  resetLayerMaskRect: (elementId) => {
    set({
      frame: updateElementIn(get().frame, elementId, (element) => ({
        ...element,
        mask: {
          ...(element.mask ?? DEFAULT_LAYER_MASK),
          rect: { ...DEFAULT_LAYER_MASK.rect },
        },
      })),
    })
  },

  loadLayerMask: async (elementId, file) => {
    const customMask = await loadShapeMaskFromFile(file)
    get().setLayerMask(elementId, {
      enabled: true,
      shape: 'custom',
      customMask,
    })
  },

  updateElementText: (elementId, patch) => {
    set({
      frame: updateElementIn(get().frame, elementId, (element) => ({
        ...element,
        text: { ...(element.text ?? createElementText()), ...patch },
      })),
    })
  },

  loadImage: async (file, elementId) => {
    const state = get()
    const id = elementId ?? state.selectedElementId
    const source = await loadImageSource(file)
    set({
      frame: updateElementIn(get().frame, id, (element) => ({
        ...element,
        source,
        backgroundOpacity: 1,
      })),
    })
  },

  setBackground: async (config, elementId) => {
    const state = get()
    const id = elementId ?? state.selectedElementId
    const source = await createBackgroundSource(config)
    set({
      frame: updateElementIn(get().frame, id, (element) => ({
        ...element,
        source,
        backgroundOpacity: 1,
      })),
    })
  },

  setElementBackgroundOpacity: (elementId, opacity) => {
    set({
      frame: updateElementIn(get().frame, elementId, (element) => ({
        ...element,
        backgroundOpacity: Math.max(0, Math.min(1, opacity)),
      })),
    })
  },

  clearElementSource: (elementId) => {
    set({
      frame: updateElementIn(get().frame, elementId, (element) => ({
        ...element,
        source: null,
        backgroundOpacity: 1,
      })),
    })
  },

  updateEffect: (elementId, patch) => {
    set({
      frame: updateElementIn(get().frame, elementId, (element) =>
        element.effect
          ? {
              ...element,
              effect: { ...element.effect, ...patch },
            }
          : element,
      ),
    })
  },

  setElementFilter: (elementId, filter) => {
    if (filter === 'mask') return
    const state = get()
    const element = findElement(state.frame, elementId)
    if (!element) return
    let effect: TerminalEffect | null = null
    if (filter !== 'none') {
      if (!element.effect) {
        effect = createDefaultEffect(
          element.name,
          defaultPaletteIdForEffect(filter) ?? undefined,
          randomSeed(),
          filter,
        )
      } else {
        const targetPalettes = palettesForEffect(filter)
        const presetBelongs = targetPalettes.some(
          (palette) => palette.id === element.effect?.preset,
        )
        const palette = presetBelongs ? null : defaultPaletteForEffect(filter)
        effect = {
          ...element.effect,
          filter,
          charset: FILTER_CHARSET[filter],
          columns: defaultColumnsFor(filter),
          params: {
            ...defaultParamsFor(filter),
            ...element.effect.params,
          },
          ...(palette
            ? {
                preset: palette.id,
                fg: palette.fg,
                bg: palette.bg,
                accent: palette.accent,
              }
            : {}),
        }
      }
    }
    set({
      frame: updateElementIn(state.frame, elementId, (item) => ({
        ...item,
        effect,
      })),
    })
  },

  setEffectSeed: (elementId, seed = randomSeed()) => {
    set({
      frame: updateElementIn(get().frame, elementId, (element) =>
        element.effect ? { ...element, effect: { ...element.effect, seed } } : element,
      ),
    })
  },

  applyPresetToElement: (elementId, presetId) => {
    set({
      frame: updateElementIn(get().frame, elementId, (element) =>
        element.effect
          ? { ...element, effect: applyPreset(element.effect, presetId) }
          : element,
      ),
    })
  },

  resetElementSettings: (elementId) => {
    set({
      frame: updateElementIn(get().frame, elementId, (element) => {
        if (!element.effect) return element
        const effect = createDefaultEffect(
          element.effect.name,
          defaultPaletteIdForEffect(element.effect.filter) ?? undefined,
          element.effect.seed,
          element.effect.filter,
        )
        return { ...element, effect, opacity: 1 }
      }),
    })
  },

  clearElementEffect: (elementId) => {
    set({
      frame: updateElementIn(get().frame, elementId, (element) => ({
        ...element,
        effect: null,
      })),
    })
  },

  setPlaying: (playing) => set({ playing }),
  setFps: (fps) => set({ fps: Math.max(1, Math.round(fps)) }),
}))
