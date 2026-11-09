/** Lienzo interactivo: capas, paneles, handles y drag & drop. */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type {
  DragEvent,
  MouseEvent as ReactMouseEvent,
  PointerEvent as ReactPointerEvent,
} from 'react'
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import type {
  CollisionDetection,
  DragEndEvent,
  DragOverEvent,
  DragStartEvent,
} from '@dnd-kit/core'
import { GripVertical, ImagePlus, Opacity, Move, Palette } from 'lucide-react'
import { useEditorStore } from '@/state/editorStore'
import { useI18n } from '@/i18n/useI18n'
import { DEFAULT_BACKGROUND } from '@/lib/background'
import {
  DEFAULT_SHAPE_RECT,
  diagonalLine,
  getPaneGeometries,
  pointInPolygon,
  rectPolygon,
  svgPointsFor,
} from '@/lib/layout/layout'
import { createShapeFadeMask } from '@/lib/layout/shapeFade'
import { createLayerCompositeSource } from '@/lib/effects/SceneRenderer'
import {
  beginHistoryTransaction,
  endHistoryTransaction,
  flushHistory,
} from '@/lib/persistence/history'
import type { LayerState, PaneGeometry, PaneState, ShapeMask } from '@/lib/types'
import { DiagramPane } from '@/components/editor/DiagramPane'

interface WorkspaceSize {
  width: number
  height: number
}

interface ContextMenuState {
  paneId: string
  x: number
  y: number
}

type LayerDragMode = 'move' | 'n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw'

interface LayerDragState {
  layerId: string
  mode: LayerDragMode
  startClientX: number
  startClientY: number
  startX: number
  startY: number
  startWidth: number
  startHeight: number
}

interface PaneDragState {
  layerId: string
  index: number
  startCut: number
  startClientY: number
}

type ShapeDragMode = LayerDragMode

interface ShapeDragState {
  layerId: string
  mode: ShapeDragMode
  startClientX: number
  startClientY: number
  startRect: { x: number; y: number; w: number; h: number }
}

interface ShapePreview {
  layerId: string
  rect: { x: number; y: number; w: number; h: number }
}

const MIN_SHAPE_SIZE = 0.08

const EMPTY_SIZE: WorkspaceSize = { width: 0, height: 0 }
const MIN_LAYER_SIZE = 40
const FULL_RECT = { x: 0, y: 0, w: 1, h: 1 }

function percent(value: number): string {
  return `${value * 100}%`
}

function clampMenu(value: number, max: number): number {
  return Math.max(8, Math.min(value, Math.max(8, max)))
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value))
}

/**
 * A mask pane renders the sibling pane effect, so the cutout and the remaining
 * area share the same filter and the shape boundary disappears.
 */
function resolvePaneEffect(panes: PaneState[], index: number, isShape: boolean) {
  const pane = panes[index]
  if (!pane?.effect) return null
  if (!isShape || pane.effect.filter !== 'mask') return pane.effect
  const sibling = panes[index === 0 ? 1 : 0]
  if (!sibling?.effect || sibling.effect.filter === 'mask') return null
  return sibling.effect
}

export function Artboard() {
  const { t } = useI18n()
  const canvas = useEditorStore((state) => state.canvas)
  const layers = useEditorStore((state) => state.layers)
  const selectedLayerId = useEditorStore((state) => state.selectedLayerId)
  const selectedPaneId = useEditorStore((state) => state.selectedPaneId)
  const selection = useEditorStore((state) => state.selection)
  const zoom = useEditorStore((state) => state.zoom)
  const autoFit = useEditorStore((state) => state.autoFit)
  const setZoom = useEditorStore((state) => state.setZoom)
  const setAutoFit = useEditorStore((state) => state.setAutoFit)
  const clipboard = useEditorStore((state) => state.clipboard)
  const playing = useEditorStore((state) => state.playing)
  const fps = useEditorStore((state) => state.fps)
  const loadImage = useEditorStore((state) => state.loadImage)
  const setBackground = useEditorStore((state) => state.setBackground)
  const selectPane = useEditorStore((state) => state.selectPane)
  const selectLayer = useEditorStore((state) => state.selectLayer)
  const updateCut = useEditorStore((state) => state.updateCut)
  const clearPane = useEditorStore((state) => state.clearPane)
  const copyPane = useEditorStore((state) => state.copyPane)
  const pastePane = useEditorStore((state) => state.pastePane)
  const swapPaneEffects = useEditorStore((state) => state.swapPaneEffects)
  const setLayerTransform = useEditorStore((state) => state.setLayerTransform)
  const setShapeRect = useEditorStore((state) => state.setShapeRect)

  const workspaceRef = useRef<HTMLDivElement>(null)
  const artboardRef = useRef<HTMLDivElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const toastTimerRef = useRef(0)
  const suppressClickRef = useRef(false)
  const suppressClickTimerRef = useRef(0)
  const layerRefs = useRef<Record<string, HTMLDivElement | null>>({})
  const cutDragRef = useRef<PaneDragState | null>(null)
  const layerDragRef = useRef<LayerDragState | null>(null)
  const shapeDragRef = useRef<ShapeDragState | null>(null)
  const shapePreviewRef = useRef<ShapePreview | null>(null)
  const shapePreviewFrameRef = useRef(0)

  const [workspace, setWorkspace] = useState<WorkspaceSize>(EMPTY_SIZE)
  const [hoveredPaneId, setHoveredPaneId] = useState<string | null>(null)
  const [draggingCut, setDraggingCut] = useState<number | null>(null)
  const [draggingLayer, setDraggingLayer] = useState(false)
  const [shapePreview, setShapePreview] = useState<ShapePreview | null>(null)
  const [contextMenu, setContextMenu] = useState<ContextMenuState | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [fileHover, setFileHover] = useState(false)
  const [activePaneId, setActivePaneId] = useState<string | null>(null)
  const [dropTargetId, setDropTargetId] = useState<string | null>(null)

  const hasSource = layers.some((layer) => layer.source)
  const selectedLayer = layers.find((layer) => layer.id === selectedLayerId) ?? layers[0]

  const dpr = useMemo(
    () =>
      typeof window === 'undefined' ? 1 : Math.min(window.devicePixelRatio || 1, 1.5),
    [],
  )

  useEffect(() => {
    const node = workspaceRef.current
    if (!node) return
    const observer = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect
      if (!rect) return
      setWorkspace({ width: rect.width, height: rect.height })
    })
    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (!autoFit || workspace.width < 10 || workspace.height < 10) return
    const margin = 44
    const fit = Math.min(
      (workspace.width - margin) / canvas.width,
      (workspace.height - margin) / canvas.height,
    )
    setZoom(clamp(fit, 0.1, 4), true)
  }, [autoFit, workspace, canvas.width, canvas.height, setZoom])

  useEffect(() => {
    const node = workspaceRef.current
    if (!node) return
    const onWheel = (event: WheelEvent) => {
      if (!event.ctrlKey && !event.metaKey) return
      event.preventDefault()
      setZoom(clamp(zoom * Math.exp(-event.deltaY * 0.0015), 0.1, 4))
    }
    node.addEventListener('wheel', onWheel, { passive: false })
    return () => node.removeEventListener('wheel', onWheel)
  }, [zoom, setZoom])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!event.ctrlKey && !event.metaKey) return
      if (event.key === '+' || event.key === '=') {
        event.preventDefault()
        setZoom(clamp(zoom * 1.15, 0.1, 4))
      } else if (event.key === '-') {
        event.preventDefault()
        setZoom(clamp(zoom / 1.15, 0.1, 4))
      } else if (event.key === '0') {
        event.preventDefault()
        setAutoFit(true)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [zoom, setZoom, setAutoFit])

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current)
      if (suppressClickTimerRef.current) {
        window.clearTimeout(suppressClickTimerRef.current)
      }
      if (shapePreviewFrameRef.current) {
        window.cancelAnimationFrame(shapePreviewFrameRef.current)
      }
    }
  }, [])

  useEffect(() => {
    if (!contextMenu) return
    const close = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setContextMenu(null)
    }
    window.addEventListener('keydown', close)
    return () => window.removeEventListener('keydown', close)
  }, [contextMenu])

  const layerGeometries = useMemo(() => {
    const map = new Map<string, PaneGeometry[]>()
    for (const layer of layers) {
      map.set(
        layer.id,
        getPaneGeometries(
          layer.layout,
          layer.panes.map((pane) => pane.id),
        ),
      )
    }
    return map
  }, [layers])

  const compositeSources = useMemo(() => {
    const map = new Map<string, HTMLCanvasElement | null>()
    layers.forEach((layer, index) => {
      if (layer.source) return
      const hasEffect = layer.panes
        .slice(0, layer.layout.count)
        .some((pane) => pane.effect)
      if (!hasEffect) return
      map.set(
        layer.id,
        createLayerCompositeSource(
          layers.slice(0, index),
          canvas.width,
          canvas.height,
          layer,
          fps,
        ),
      )
    })
    return map
  }, [layers, canvas.width, canvas.height, fps])

  const fadeMasks = useMemo(() => {
    const map = new Map<string, ShapeMask>()
    for (const layer of layers) {
      if (layer.layout.orientation !== 'shape') continue
      const mode = layer.layout.shapeMode ?? 'independent'
      if (mode === 'independent') continue
      const rect =
        shapePreview && shapePreview.layerId === layer.id
          ? shapePreview.rect
          : (layer.layout.shapeRect ?? DEFAULT_SHAPE_RECT)
      const mask = createShapeFadeMask({
        layerWidth: layer.width,
        layerHeight: layer.height,
        shape: layer.layout.shape ?? 'circle',
        shapeRect: rect,
        mode,
        fade: layer.layout.shapeFade ?? 0.5,
        customMask: layer.layout.customMask,
        maxWidth: 320,
      })
      if (mask) map.set(layer.id, mask)
    }
    return map
  }, [layers, shapePreview])

  const selectedGeometries = useMemo(() => {
    if (!selectedLayer) return []
    const preview =
      shapePreview && shapePreview.layerId === selectedLayer.id ? shapePreview.rect : null
    if (preview) {
      return getPaneGeometries(
        { ...selectedLayer.layout, shapeRect: preview },
        selectedLayer.panes.map((pane) => pane.id),
      )
    }
    return layerGeometries.get(selectedLayer.id) ?? []
  }, [selectedLayer, layerGeometries, shapePreview])

  const selectedDiagonalLines = useMemo(
    () =>
      selectedLayer &&
      selectedLayer.layout.orientation === 'diagonal' &&
      selectedLayer.layout.count > 1
        ? selectedLayer.layout.cuts.map((cut, index) => ({
            index,
            cut,
            line: diagonalLine(selectedLayer.layout.diagonalDirection, 2 * cut - 1),
          }))
        : [],
    [selectedLayer],
  )

  const displayWidth = Math.max(1, Math.round(canvas.width * zoom))
  const displayHeight = Math.max(1, Math.round(canvas.height * zoom))

  const showToast = (message: string) => {
    setToast(message)
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current)
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2400)
  }

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
  )

  const collisionDetection = useCallback<CollisionDetection>(
    ({ active, pointerCoordinates }) => {
      if (!pointerCoordinates) return []
      const bounds = artboardRef.current?.getBoundingClientRect()
      if (!bounds) return []
      const scale = bounds.width / Math.max(1, canvas.width)
      const point = {
        x: (pointerCoordinates.x - bounds.left) / Math.max(0.001, scale),
        y: (pointerCoordinates.y - bounds.top) / Math.max(0.001, scale),
      }
      for (const layer of layers) {
        if (!layer.visible || !layer.source) continue
        if (
          point.x < layer.x ||
          point.y < layer.y ||
          point.x > layer.x + layer.width ||
          point.y > layer.y + layer.height
        ) {
          continue
        }
        const local = {
          x: (point.x - layer.x) / Math.max(1, layer.width),
          y: (point.y - layer.y) / Math.max(1, layer.height),
        }
        const geometries = layerGeometries.get(layer.id) ?? []
        const hit = geometries.find(
          (geometry) =>
            String(geometry.paneId) !== String(active.id) &&
            pointInPolygon(local, geometry.polygon),
        )
        if (hit) return [{ id: hit.paneId }]
      }
      return []
    },
    [canvas.width, layerGeometries, layers],
  )

  const activePaneInfo = (() => {
    if (!activePaneId) return null
    for (const layer of layers) {
      const visible = layer.panes.slice(0, layer.layout.count)
      const index = visible.findIndex((pane) => pane.id === activePaneId)
      if (index >= 0) return { layer, pane: visible[index], index }
    }
    return null
  })()

  const keepClickSuppressed = () => {
    suppressClickRef.current = true
    if (suppressClickTimerRef.current) {
      window.clearTimeout(suppressClickTimerRef.current)
    }
    suppressClickTimerRef.current = window.setTimeout(() => {
      suppressClickRef.current = false
    }, 250)
  }

  const handleSelectPane = (paneId: string) => {
    if (suppressClickRef.current) return
    selectPane(paneId)
  }

  const handleDndStart = ({ active }: DragStartEvent) => {
    const paneId = String(active.id)
    suppressClickRef.current = true
    setActivePaneId(paneId)
    setDropTargetId(null)
    selectPane(paneId)
  }

  const handleDndOver = ({ over }: DragOverEvent) => {
    setDropTargetId(over ? String(over.id) : null)
  }

  const handleDndEnd = ({ active, over }: DragEndEvent) => {
    setActivePaneId(null)
    setDropTargetId(null)
    keepClickSuppressed()
    if (over && String(over.id) !== String(active.id)) {
      swapPaneEffects(String(active.id), String(over.id))
      showToast(t('panelsSwapped'))
    }
  }

  const handleDndCancel = () => {
    setActivePaneId(null)
    setDropTargetId(null)
    keepClickSuppressed()
  }

  const handleFile = (file: File | undefined) => {
    if (!file || !file.type.startsWith('image/')) return
    void loadImage(file, selectedLayer?.id).catch(() => undefined)
  }

  const handleBackground = (kind: 'color' | 'gradient') => {
    void setBackground({ ...DEFAULT_BACKGROUND, kind }, selectedLayer?.id).catch(
      () => undefined,
    )
  }

  const handleDragOverFiles = (event: DragEvent<HTMLDivElement>) => {
    if (event.dataTransfer.types.includes('Files')) {
      event.preventDefault()
      setFileHover(true)
    }
  }

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    if (!event.dataTransfer.types.includes('Files')) return
    event.preventDefault()
    event.stopPropagation()
    setFileHover(false)
    const file = Array.from(event.dataTransfer.files).find((item) =>
      item.type.startsWith('image/'),
    )
    if (file) handleFile(file)
  }

  const openContextMenu = (event: ReactMouseEvent<HTMLDivElement>, paneId: string) => {
    event.preventDefault()
    event.stopPropagation()
    selectPane(paneId)
    setContextMenu({ paneId, x: event.clientX, y: event.clientY })
  }

  const paneInfo = (paneId: string) => {
    for (const layer of layers) {
      const visible = layer.panes.slice(0, layer.layout.count)
      const index = visible.findIndex((pane) => pane.id === paneId)
      if (index >= 0) return { layer, pane: visible[index], index }
    }
    return null
  }

  const contextInfo = contextMenu ? paneInfo(contextMenu.paneId) : null

  const handleClear = (pane: PaneState, index: number) => {
    selectPane(pane.id)
    clearPane(pane.id)
    showToast(`${t('panelCleared')} ${index + 1}`)
  }

  const handleCopy = (paneId: string) => {
    copyPane(paneId)
    const info = paneInfo(paneId)
    showToast(`${t('panelCopied')} ${info ? info.index + 1 : ''}`)
    setContextMenu(null)
  }

  const handlePaste = (paneId: string) => {
    pastePane(paneId)
    const info = paneInfo(paneId)
    showToast(`${t('panelPasted')} ${info ? info.index + 1 : ''}`)
    setContextMenu(null)
  }

  const startCutDrag = (
    event: ReactPointerEvent<HTMLDivElement>,
    layer: LayerState,
    index: number,
  ) => {
    event.preventDefault()
    event.stopPropagation()
    event.currentTarget.setPointerCapture(event.pointerId)
    beginHistoryTransaction()
    cutDragRef.current = {
      layerId: layer.id,
      index,
      startCut: layer.layout.cuts[index],
      startClientY: event.clientY,
    }
    setDraggingCut(index)
  }

  const moveCutDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = cutDragRef.current
    if (!drag) return
    const layer = layers.find((item) => item.id === drag.layerId)
    if (!layer) return
    const bounds = layerRefs.current[layer.id]?.getBoundingClientRect()
    if (!bounds) return
    const value =
      layer.layout.orientation === 'vertical'
        ? (event.clientX - bounds.left) / Math.max(1, bounds.width)
        : (event.clientY - bounds.top) / Math.max(1, bounds.height)
    updateCut(drag.index, value)
  }

  const endCutDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
    cutDragRef.current = null
    setDraggingCut(null)
    endHistoryTransaction()
  }

  const moveDiagonal = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = cutDragRef.current
    if (!drag) return
    const layer = layers.find((item) => item.id === drag.layerId)
    if (!layer) return
    const bounds = layerRefs.current[layer.id]?.getBoundingClientRect()
    if (!bounds) return
    const delta = (event.clientY - drag.startClientY) / Math.max(1, bounds.height)
    updateCut(drag.index, drag.startCut + delta / 2)
  }

  const startLayerDrag = (
    event: ReactPointerEvent<HTMLDivElement>,
    layer: LayerState,
    mode: LayerDragMode,
  ) => {
    event.preventDefault()
    event.stopPropagation()
    selectLayer(layer.id)
    beginHistoryTransaction()
    event.currentTarget.setPointerCapture(event.pointerId)
    layerDragRef.current = {
      layerId: layer.id,
      mode,
      startClientX: event.clientX,
      startClientY: event.clientY,
      startX: layer.x,
      startY: layer.y,
      startWidth: layer.width,
      startHeight: layer.height,
    }
    setDraggingLayer(true)
  }

  const moveLayerDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = layerDragRef.current
    if (!drag) return
    const dx = (event.clientX - drag.startClientX) / zoom
    const dy = (event.clientY - drag.startClientY) / zoom
    let x = drag.startX
    let y = drag.startY
    let width = drag.startWidth
    let height = drag.startHeight

    if (drag.mode.includes('e')) width = drag.startWidth + dx
    if (drag.mode.includes('s')) height = drag.startHeight + dy
    if (drag.mode.includes('w')) {
      width = drag.startWidth - dx
      x = drag.startX + dx
    }
    if (drag.mode.includes('n')) {
      height = drag.startHeight - dy
      y = drag.startY + dy
    }

    const layer = layers.find((item) => item.id === drag.layerId)
    if (layer?.lockAspect && drag.mode !== 'move') {
      const ratio = layer.source
        ? layer.source.width / Math.max(1, layer.source.height)
        : drag.startWidth / Math.max(1, drag.startHeight)
      if (drag.mode.includes('e') || drag.mode.includes('w')) {
        height = width / Math.max(0.0001, ratio)
      } else if (drag.mode.includes('n') || drag.mode.includes('s')) {
        width = height * ratio
      }
    }

    if (width < MIN_LAYER_SIZE) {
      if (drag.mode.includes('w')) x -= MIN_LAYER_SIZE - width
      width = MIN_LAYER_SIZE
    }
    if (height < MIN_LAYER_SIZE) {
      if (drag.mode.includes('n')) y -= MIN_LAYER_SIZE - height
      height = MIN_LAYER_SIZE
    }

    if (drag.mode === 'move') {
      setLayerTransform(drag.layerId, {
        x: drag.startX + dx,
        y: drag.startY + dy,
      })
    } else {
      setLayerTransform(drag.layerId, { x, y, width, height })
    }
  }

  const endLayerDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
    layerDragRef.current = null
    setDraggingLayer(false)
    endHistoryTransaction()
  }

  const startShapeDrag = (
    event: ReactPointerEvent<HTMLDivElement>,
    layer: LayerState,
    mode: ShapeDragMode,
  ) => {
    event.preventDefault()
    event.stopPropagation()
    selectLayer(layer.id)
    flushHistory()
    event.currentTarget.setPointerCapture(event.pointerId)
    shapeDragRef.current = {
      layerId: layer.id,
      mode,
      startClientX: event.clientX,
      startClientY: event.clientY,
      startRect: layer.layout.shapeRect ?? { ...DEFAULT_SHAPE_RECT },
    }
  }

  const moveShapeDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = shapeDragRef.current
    if (!drag) return
    const bounds = layerRefs.current[drag.layerId]?.getBoundingClientRect()
    if (!bounds) return
    const dx = (event.clientX - drag.startClientX) / Math.max(1, bounds.width)
    const dy = (event.clientY - drag.startClientY) / Math.max(1, bounds.height)
    const start = drag.startRect
    let { x, y, w, h } = start

    if (drag.mode === 'move') {
      x = clamp(start.x + dx, 0, 1 - start.w)
      y = clamp(start.y + dy, 0, 1 - start.h)
    } else {
      if (drag.mode.includes('e')) {
        w = clamp(start.w + dx, MIN_SHAPE_SIZE, 1 - start.x)
      }
      if (drag.mode.includes('s')) {
        h = clamp(start.h + dy, MIN_SHAPE_SIZE, 1 - start.y)
      }
      if (drag.mode.includes('w')) {
        const right = start.x + start.w
        x = clamp(start.x + dx, 0, right - MIN_SHAPE_SIZE)
        w = right - x
      }
      if (drag.mode.includes('n')) {
        const bottom = start.y + start.h
        y = clamp(start.y + dy, 0, bottom - MIN_SHAPE_SIZE)
        h = bottom - y
      }

      if (event.ctrlKey || event.metaKey) {
        const ratio = start.w / Math.max(0.0001, start.h)
        const centerX = start.x + start.w / 2
        const centerY = start.y + start.h / 2
        const horizontalAnchor = drag.mode.includes('w')
          ? 'right'
          : drag.mode.includes('e')
            ? 'left'
            : 'center'
        const verticalAnchor = drag.mode.includes('n')
          ? 'bottom'
          : drag.mode.includes('s')
            ? 'top'
            : 'center'
        const maxW =
          horizontalAnchor === 'right'
            ? start.x + start.w
            : horizontalAnchor === 'left'
              ? 1 - start.x
              : 2 * Math.min(centerX, 1 - centerX)
        const maxH =
          verticalAnchor === 'bottom'
            ? start.y + start.h
            : verticalAnchor === 'top'
              ? 1 - start.y
              : 2 * Math.min(centerY, 1 - centerY)
        const horizontalDriver = drag.mode.includes('e') || drag.mode.includes('w')
        const verticalDriver = drag.mode.includes('n') || drag.mode.includes('s')
        let useWidth = horizontalDriver
        if (horizontalDriver && verticalDriver) {
          useWidth =
            Math.abs((w - start.w) / Math.max(0.0001, start.w)) >=
            Math.abs((h - start.h) / Math.max(0.0001, start.h))
        } else if (verticalDriver) {
          useWidth = false
        }

        if (useWidth) {
          w = Math.max(MIN_SHAPE_SIZE, w)
          h = w / ratio
          if (h > maxH) {
            h = maxH
            w = h * ratio
          }
          if (h < MIN_SHAPE_SIZE) {
            h = MIN_SHAPE_SIZE
            w = h * ratio
          }
        } else {
          h = Math.max(MIN_SHAPE_SIZE, h)
          w = h * ratio
          if (w > maxW) {
            w = maxW
            h = w / ratio
          }
          if (w < MIN_SHAPE_SIZE) {
            w = MIN_SHAPE_SIZE
            h = w / ratio
          }
        }

        x =
          horizontalAnchor === 'right'
            ? start.x + start.w - w
            : horizontalAnchor === 'left'
              ? start.x
              : centerX - w / 2
        y =
          verticalAnchor === 'bottom'
            ? start.y + start.h - h
            : verticalAnchor === 'top'
              ? start.y
              : centerY - h / 2
        x = clamp(x, 0, 1 - w)
        y = clamp(y, 0, 1 - h)
      }
    }

    const next: ShapePreview = {
      layerId: drag.layerId,
      rect: { x, y, w, h },
    }
    shapePreviewRef.current = next
    if (shapePreviewFrameRef.current) return
    shapePreviewFrameRef.current = window.requestAnimationFrame(() => {
      shapePreviewFrameRef.current = 0
      setShapePreview(shapePreviewRef.current)
    })
  }

  const endShapeDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
    shapeDragRef.current = null
    if (shapePreviewFrameRef.current) {
      window.cancelAnimationFrame(shapePreviewFrameRef.current)
      shapePreviewFrameRef.current = 0
    }
    const preview = shapePreviewRef.current
    shapePreviewRef.current = null
    if (preview) {
      setShapeRect(preview.rect)
      setShapePreview(null)
    }
  }

  const layerTransformHandles: Array<{
    mode: LayerDragMode
    className: string
  }> = [
    { mode: 'nw', className: 'left-0 top-0 cursor-nwse-resize' },
    { mode: 'n', className: 'left-1/2 top-0 -translate-x-1/2 cursor-ns-resize' },
    { mode: 'ne', className: 'right-0 top-0 cursor-nesw-resize' },
    { mode: 'e', className: 'right-0 top-1/2 -translate-y-1/2 cursor-ew-resize' },
    { mode: 'se', className: 'right-0 bottom-0 cursor-nwse-resize' },
    { mode: 's', className: 'left-1/2 bottom-0 -translate-x-1/2 cursor-ns-resize' },
    { mode: 'sw', className: 'left-0 bottom-0 cursor-nesw-resize' },
    { mode: 'w', className: 'left-0 top-1/2 -translate-y-1/2 cursor-ew-resize' },
  ]
  const shapeTransformHandles = layerTransformHandles
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div
        ref={workspaceRef}
        className="term-workspace relative flex min-h-0 flex-1 overflow-auto"
        onDragOver={handleDragOverFiles}
        onDragLeave={(event) => {
          const next = event.relatedTarget
          if (next instanceof Node && event.currentTarget.contains(next)) return
          setFileHover(false)
        }}
        onDrop={handleDrop}
      >
        {hasSource ? (
          <div className="relative min-h-full min-w-full p-[22px]">
            <div
              ref={artboardRef}
              data-testid="artboard"
              className="relative m-auto overflow-hidden rounded-md border border-[#2b322d] bg-black shadow-[0_0_60px_rgba(200,255,77,0.08)]"
              style={{
                width: displayWidth,
                height: displayHeight,
                opacity: canvas.opacity,
              }}
            >
              <DndContext
                sensors={sensors}
                collisionDetection={collisionDetection}
                onDragStart={handleDndStart}
                onDragOver={handleDndOver}
                onDragEnd={handleDndEnd}
                onDragCancel={handleDndCancel}
              >
                {layers.map((layer, layerIndex) => {
                  if (!layer.visible) return null
                  const previewRect =
                    shapePreview && shapePreview.layerId === layer.id
                      ? shapePreview.rect
                      : null
                  const geometries = previewRect
                    ? getPaneGeometries(
                        { ...layer.layout, shapeRect: previewRect },
                        layer.panes.map((pane) => pane.id),
                      )
                    : (layerGeometries.get(layer.id) ?? [])
                  const visiblePanes = layer.panes.slice(0, layer.layout.count)
                  const isSelectedLayer = layer.id === selectedLayerId
                  const composite = compositeSources.get(layer.id) ?? null
                  const sourceImage = layer.source?.image ?? composite
                  const sourceWidth = layer.source?.width ?? composite?.width ?? 0
                  const sourceHeight = layer.source?.height ?? composite?.height ?? 0
                  const shapeRect =
                    previewRect ?? layer.layout.shapeRect ?? DEFAULT_SHAPE_RECT
                  const shapeMode = layer.layout.shapeMode ?? 'independent'
                  const isOrigin =
                    layer.layout.orientation === 'shape' && shapeMode !== 'independent'
                  const fadeMask = fadeMasks.get(layer.id)
                  return (
                    <div
                      key={layer.id}
                      ref={(node) => {
                        layerRefs.current[layer.id] = node
                      }}
                      className="absolute"
                      style={{
                        left: layer.x * zoom,
                        top: layer.y * zoom,
                        width: layer.width * zoom,
                        height: layer.height * zoom,
                        opacity: layer.opacity,
                      }}
                    >
                      {layer.source && (
                        <img
                          src={layer.source.url}
                          alt=""
                          draggable={false}
                          className="pointer-events-none absolute inset-0 h-full w-full select-none object-cover"
                          style={{
                            opacity:
                              layer.source.kind === 'background'
                                ? (layer.backgroundOpacity ?? 1)
                                : 1,
                          }}
                        />
                      )}

                      {sourceImage &&
                        (isOrigin
                          ? (() => {
                              const driverPane =
                                visiblePanes.find((pane) => pane.effect) ??
                                visiblePanes[0]
                              if (!driverPane) return null
                              const driverIndex = visiblePanes.indexOf(driverPane)
                              const driverEffect = resolvePaneEffect(
                                visiblePanes,
                                driverIndex,
                                true,
                              )
                              const fullGeometry = geometries[1] ?? {
                                paneId: driverPane.id,
                                index: 0,
                                polygon: rectPolygon(FULL_RECT),
                                bounds: FULL_RECT,
                                labelCorner: 'top-left' as const,
                                labelPoint: { x: 0, y: 0 },
                              }
                              return (
                                <DiagramPane
                                  key={driverPane.id}
                                  pane={driverPane}
                                  index={0}
                                  geometry={fullGeometry}
                                  effect={driverEffect}
                                  renderGeometry={fullGeometry}
                                  mask={fadeMask}
                                  maskRect={FULL_RECT}
                                  label={t('singleEffect')}
                                  image={sourceImage}
                                  imageWidth={sourceWidth}
                                  imageHeight={sourceHeight}
                                  playing={playing}
                                  fps={fps}
                                  artboardWidth={layer.width * zoom}
                                  artboardHeight={layer.height * zoom}
                                  dpr={dpr}
                                  selected={
                                    selection === 'pane' &&
                                    driverPane.id === selectedPaneId
                                  }
                                  dropTarget={false}
                                  onSelect={handleSelectPane}
                                  onContextMenu={openContextMenu}
                                  onClear={handleClear}
                                  onHover={setHoveredPaneId}
                                />
                              )
                            })()
                          : visiblePanes
                              .map((pane, index) => ({ pane, index }))
                              .sort((a, b) =>
                                layer.layout.orientation === 'shape'
                                  ? b.index - a.index
                                  : a.index - b.index,
                              )
                              .map(({ pane, index }) => {
                                const geometry = geometries[index]
                                if (!geometry) return null
                                return (
                                  <DiagramPane
                                    key={pane.id}
                                    pane={pane}
                                    index={index}
                                    geometry={geometry}
                                    effect={resolvePaneEffect(
                                      visiblePanes,
                                      index,
                                      layer.layout.orientation === 'shape',
                                    )}
                                    renderGeometry={
                                      layer.layout.orientation === 'shape' &&
                                      pane.effect?.filter === 'mask'
                                        ? geometries[index === 0 ? 1 : 0]
                                        : undefined
                                    }
                                    mask={
                                      layer.layout.orientation === 'shape' &&
                                      layer.layout.shape === 'custom' &&
                                      index === 0
                                        ? layer.layout.customMask
                                        : undefined
                                    }
                                    maskRect={shapeRect}
                                    image={sourceImage}
                                    imageWidth={sourceWidth}
                                    imageHeight={sourceHeight}
                                    playing={playing}
                                    fps={fps}
                                    artboardWidth={layer.width * zoom}
                                    artboardHeight={layer.height * zoom}
                                    dpr={dpr}
                                    selected={
                                      selection === 'pane' && pane.id === selectedPaneId
                                    }
                                    dropTarget={pane.id === dropTargetId}
                                    onSelect={handleSelectPane}
                                    onContextMenu={openContextMenu}
                                    onClear={handleClear}
                                    onHover={setHoveredPaneId}
                                  />
                                )
                              }))}

                      {isSelectedLayer && layer.layout.orientation === 'shape' && (
                        <div
                          data-testid="shape-transform-box"
                          className="pointer-events-none absolute z-30 border border-dashed border-[#c8ff4d]/80"
                          style={{
                            left: `${shapeRect.x * 100}%`,
                            top: `${shapeRect.y * 100}%`,
                            width: `${shapeRect.w * 100}%`,
                            height: `${shapeRect.h * 100}%`,
                          }}
                        >
                          <div
                            data-testid="shape-move-handle"
                            onPointerDown={(event) =>
                              startShapeDrag(event, layer, 'move')
                            }
                            onPointerMove={moveShapeDrag}
                            onPointerUp={endShapeDrag}
                            onPointerCancel={endShapeDrag}
                            className="pointer-events-auto absolute left-1/2 top-1/2 flex h-5 w-5 -translate-x-1/2 -translate-y-1/2 cursor-grab touch-none items-center justify-center rounded-full border border-[#080a09] bg-[#c8ff4d] text-[#0b0f0a] active:cursor-grabbing"
                            title={t('shapes')}
                          >
                            <Move size={11} />
                          </div>
                          {shapeTransformHandles.map((handle) => (
                            <div
                              key={handle.mode}
                              data-testid={`shape-resize-${handle.mode}`}
                              onPointerDown={(event) =>
                                startShapeDrag(event, layer, handle.mode)
                              }
                              onPointerMove={moveShapeDrag}
                              onPointerUp={endShapeDrag}
                              onPointerCancel={endShapeDrag}
                              className={`pointer-events-auto absolute h-2.5 w-2.5 rounded-sm border border-[#080a09] bg-[#c8ff4d] ${handle.className}`}
                            />
                          ))}
                        </div>
                      )}

                      {isSelectedLayer && selectedGeometries.length > 0 && (
                        <svg
                          className="pointer-events-none absolute inset-0 z-20 h-full w-full"
                          viewBox="0 0 100 100"
                          preserveAspectRatio="none"
                          aria-hidden="true"
                        >
                          {selectedGeometries.map((geometry) => {
                            const selected = geometry.paneId === selectedPaneId
                            const hovered = geometry.paneId === hoveredPaneId
                            const target = geometry.paneId === dropTargetId
                            return (
                              <polygon
                                key={geometry.paneId}
                                points={svgPointsFor(geometry.polygon)}
                                fill={target ? 'rgba(200,255,77,0.07)' : 'none'}
                                stroke={
                                  target
                                    ? '#c8ff4d'
                                    : selected
                                      ? '#c8ff4d'
                                      : hovered
                                        ? 'rgba(200,255,77,0.5)'
                                        : 'rgba(200,255,77,0.14)'
                                }
                                strokeWidth={
                                  target ? 2 : selected ? 1.4 : hovered ? 1.1 : 0.6
                                }
                                vectorEffect="non-scaling-stroke"
                                strokeLinejoin="round"
                              />
                            )
                          })}
                          {selectedDiagonalLines.map(({ index, line }) => (
                            <line
                              key={`diagonal-${index}`}
                              x1={line.start.x * 100}
                              y1={line.start.y * 100}
                              x2={line.end.x * 100}
                              y2={line.end.y * 100}
                              stroke="rgba(200,255,77,0.35)"
                              strokeWidth={0.7}
                              vectorEffect="non-scaling-stroke"
                            />
                          ))}
                        </svg>
                      )}

                      {isSelectedLayer &&
                        layer.layout.orientation !== 'diagonal' &&
                        layer.layout.orientation !== 'shape' &&
                        layer.layout.cuts.map((cut, index) => (
                          <div
                            key={index}
                            data-testid={`cut-handle-${index}`}
                            role="separator"
                            aria-orientation={
                              layer.layout.orientation === 'vertical'
                                ? 'vertical'
                                : 'horizontal'
                            }
                            className={`absolute z-30 touch-none ${
                              layer.layout.orientation === 'vertical'
                                ? 'cursor-col-resize'
                                : 'cursor-row-resize'
                            }`}
                            style={
                              layer.layout.orientation === 'vertical'
                                ? {
                                    left: percent(cut),
                                    top: 0,
                                    width: 14,
                                    height: '100%',
                                    transform: 'translateX(-50%)',
                                  }
                                : {
                                    left: 0,
                                    top: percent(cut),
                                    width: '100%',
                                    height: 14,
                                    transform: 'translateY(-50%)',
                                  }
                            }
                            onPointerDown={(event) => startCutDrag(event, layer, index)}
                            onPointerMove={moveCutDrag}
                            onPointerUp={endCutDrag}
                            onPointerCancel={endCutDrag}
                            onClick={(event) => event.stopPropagation()}
                          >
                            <div
                              className={`absolute bg-[#c8ff4d]/30 transition-colors hover:bg-[#c8ff4d]/70 ${
                                draggingCut === index ? 'bg-[#c8ff4d]/80' : ''
                              } ${
                                layer.layout.orientation === 'vertical'
                                  ? 'inset-y-0 left-1/2 w-px'
                                  : 'inset-x-0 top-1/2 h-px'
                              }`}
                            />
                            <div
                              className={`absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#c8ff4d]/55 shadow-[0_0_8px_rgba(200,255,77,0.35)] transition-colors hover:bg-[#c8ff4d]/90 ${
                                draggingCut === index ? 'bg-[#c8ff4d]' : ''
                              } ${
                                layer.layout.orientation === 'vertical'
                                  ? 'h-8 w-1'
                                  : 'h-1 w-8'
                              }`}
                            />
                          </div>
                        ))}

                      {isSelectedLayer &&
                        selectedDiagonalLines.map(({ index, line }) => (
                          <div
                            key={`diagonal-handle-${index}`}
                            data-testid={`diagonal-handle-${index}`}
                            className="absolute z-30 touch-none"
                            style={{
                              left: percent((line.start.x + line.end.x) / 2),
                              top: percent((line.start.y + line.end.y) / 2),
                              transform: 'translate(-50%, -50%)',
                            }}
                            onPointerDown={(event) => {
                              event.preventDefault()
                              event.stopPropagation()
                              event.currentTarget.setPointerCapture(event.pointerId)
                              beginHistoryTransaction()
                              cutDragRef.current = {
                                layerId: layer.id,
                                index,
                                startCut: layer.layout.cuts[index],
                                startClientY: event.clientY,
                              }
                              setDraggingCut(index)
                            }}
                            onPointerMove={moveDiagonal}
                            onPointerUp={endCutDrag}
                            onPointerCancel={endCutDrag}
                          >
                            <div
                              className={`flex h-6 w-9 cursor-ns-resize items-center justify-center rounded border border-[#c8ff4d]/45 bg-black/80 text-[#dcff9a] backdrop-blur-sm transition ${
                                draggingCut === index
                                  ? 'border-[#c8ff4d] bg-[#c8ff4d]/20'
                                  : ''
                              }`}
                            >
                              <span className="text-[10px] leading-none">◢◤</span>
                            </div>
                          </div>
                        ))}

                      <div
                        data-testid={
                          isSelectedLayer
                            ? 'layer-move-handle'
                            : `layer-drag-${layerIndex}`
                        }
                        onPointerDown={(event) => startLayerDrag(event, layer, 'move')}
                        onPointerMove={moveLayerDrag}
                        onPointerUp={endLayerDrag}
                        onPointerCancel={endLayerDrag}
                        className={`absolute left-2 top-2 z-40 flex max-w-[70%] cursor-grab touch-none items-center gap-1 rounded border border-[#c8ff4d]/45 bg-black/80 px-1.5 py-0.5 text-[9px] uppercase tracking-[0.1em] text-[#e9f5cf] backdrop-blur-sm active:cursor-grabbing ${
                          draggingLayer ? 'border-[#c8ff4d]' : ''
                        }`}
                        title={layer.name}
                      >
                        <GripVertical size={10} />
                        <span className="truncate">{layer.name}</span>
                      </div>
                    </div>
                  )
                })}

                {selection === 'layer' && selectedLayer && (
                  <div
                    data-testid="layer-transform-box"
                    className="pointer-events-none absolute z-40 border border-[#c8ff4d]"
                    style={{
                      left: selectedLayer.x * zoom,
                      top: selectedLayer.y * zoom,
                      width: selectedLayer.width * zoom,
                      height: selectedLayer.height * zoom,
                    }}
                  >
                    {layerTransformHandles.map((handle) => (
                      <div
                        key={handle.mode}
                        data-testid={`layer-resize-${handle.mode}`}
                        onPointerDown={(event) =>
                          startLayerDrag(event, selectedLayer, handle.mode)
                        }
                        onPointerMove={moveLayerDrag}
                        onPointerUp={endLayerDrag}
                        onPointerCancel={endLayerDrag}
                        className={`pointer-events-auto absolute h-2.5 w-2.5 rounded-sm border border-[#080a09] bg-[#c8ff4d] ${handle.className}`}
                      />
                    ))}
                  </div>
                )}

                <DragOverlay
                  zIndex={9999}
                  dropAnimation={{
                    duration: 220,
                    easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
                  }}
                >
                  {activePaneInfo ? (
                    <div
                      data-testid="pane-drag-overlay"
                      className="pointer-events-none w-[232px] rounded-lg border border-[#c8ff4d]/60 bg-[#111412]/95 p-3 shadow-[0_18px_50px_rgba(0,0,0,0.7),0_0_28px_rgba(200,255,77,0.16)] backdrop-blur-md"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.14em] text-[#e9f5cf]">
                          <GripVertical size={12} />
                          {t('panel')} {activePaneInfo.index + 1}
                        </span>
                        <span className="h-2 w-2 rounded-full bg-[#c8ff4d]" />
                      </div>
                      <div className="mt-2 h-16 overflow-hidden rounded border border-[#242b26] bg-[#080a09] p-2">
                        <div className="font-mono text-[10px] leading-[1.3] text-[#f0f2ea]">
                          ｱｲｳｴｵ 01001
                          <br />
                          {activePaneInfo.pane.effect
                            ? `${activePaneInfo.pane.effect.filter.toUpperCase()} · ${activePaneInfo.pane.effect.preset}`
                            : `> ${t('emptyPanel')}`}
                          <br />
                          {activePaneInfo.pane.effect
                            ? `${activePaneInfo.pane.effect.columns} col`
                            : '> _'}
                        </div>
                      </div>
                      <p className="mt-2 text-[9px] uppercase tracking-[0.12em] text-[#8d978f]">
                        {t('dragToSwap')}
                      </p>
                    </div>
                  ) : null}
                </DragOverlay>
              </DndContext>
            </div>
          </div>
        ) : (
          <div
            data-testid="empty-state"
            className="flex min-h-full w-full items-center justify-center p-6"
          >
            <div className="flex max-w-md flex-col items-center gap-4 text-center">
              <div className="font-mono text-3xl text-[#c8ff4d] [text-shadow:0_0_20px_rgba(200,255,77,0.65)]">
                &gt;_
              </div>
              <h2 className="text-xl font-medium text-[#f5f7ee]">{t('noImageTitle')}</h2>
              <p className="max-w-sm text-sm leading-relaxed text-[#9cc4ad]">
                {t('noImageBody')}
              </p>
              <button
                type="button"
                data-testid="empty-upload-button"
                onClick={() => fileInputRef.current?.click()}
                className="mt-1 inline-flex items-center gap-2 rounded border border-[#c8ff4d]/60 bg-[#c8ff4d]/10 px-4 py-2 text-sm text-[#e9f5cf] transition hover:bg-[#c8ff4d]/20"
              >
                <ImagePlus size={16} />
                {t('browse')}
              </button>
              <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  data-testid="empty-background-color"
                  onClick={() => handleBackground('color')}
                  className="inline-flex items-center gap-2 rounded border border-[#2b322d] bg-[#151917] px-3 py-1.5 text-[11px] text-[#b7c0b7] transition hover:border-[#c8ff4d]/50 hover:text-[#eef7db]"
                >
                  <Palette size={14} />
                  {t('useColorBackground')}
                </button>
                <button
                  type="button"
                  data-testid="empty-background-gradient"
                  onClick={() => handleBackground('gradient')}
                  className="inline-flex items-center gap-2 rounded border border-[#2b322d] bg-[#151917] px-3 py-1.5 text-[11px] text-[#b7c0b7] transition hover:border-[#c8ff4d]/50 hover:text-[#eef7db]"
                >
                  <Opacity size={14} />
                  {t('useGradientBackground')}
                </button>
              </div>
              <p className="text-[11px] uppercase tracking-[0.16em] text-[#7f8a81]">
                {t('supportedFormats')}
              </p>
            </div>
          </div>
        )}

        {fileHover && (
          <div
            data-testid="image-drop-overlay"
            className="pointer-events-none absolute inset-0 z-50 flex items-center justify-center border-2 border-dashed border-[#c8ff4d] bg-black/60 backdrop-blur-sm"
          >
            <div className="rounded border border-[#c8ff4d]/50 bg-black/80 px-4 py-3 text-sm text-[#e9f5cf]">
              {t('dropImage')}
            </div>
          </div>
        )}
      </div>

      {contextMenu && contextInfo && (
        <>
          <div
            className="fixed inset-0 z-40"
            onMouseDown={() => setContextMenu(null)}
            onContextMenu={(event) => {
              event.preventDefault()
              setContextMenu(null)
            }}
          />
          <div
            data-testid="pane-context-menu"
            className="fixed z-50 min-w-[190px] overflow-hidden rounded border border-[#353d37] bg-[#111412] py-1 shadow-[0_10px_40px_rgba(0,0,0,0.6)]"
            style={{
              left: clampMenu(contextMenu.x, window.innerWidth - 220),
              top: clampMenu(contextMenu.y, window.innerHeight - 150),
            }}
          >
            <div className="px-3 py-1 text-[9px] uppercase tracking-[0.14em] text-[#7f8a81]">
              {t('panel')} {contextInfo.index + 1}
            </div>
            <button
              type="button"
              data-testid="context-copy"
              onClick={() => handleCopy(contextMenu.paneId)}
              className="block w-full px-3 py-1.5 text-left text-[11px] text-[#d7ddd5] transition hover:bg-[#c8ff4d]/10 hover:text-[#f5f7ee]"
            >
              {t('copyPanel')} {contextInfo.index + 1}
            </button>
            {clipboard && (
              <button
                type="button"
                data-testid="context-paste"
                onClick={() => handlePaste(contextMenu.paneId)}
                className="block w-full px-3 py-1.5 text-left text-[11px] text-[#d7ddd5] transition hover:bg-[#c8ff4d]/10 hover:text-[#f5f7ee]"
              >
                {t('pastePanel')} {contextInfo.index + 1}
              </button>
            )}
            <button
              type="button"
              data-testid="context-clear"
              onClick={() => {
                clearPane(contextMenu.paneId)
                showToast(`${t('panelCleared')} ${contextInfo.index + 1}`)
                setContextMenu(null)
              }}
              className="block w-full px-3 py-1.5 text-left text-[11px] text-[#e18b8b] transition hover:bg-[#e18b8b]/10 hover:text-[#ffc0c0]"
            >
              {t('clearPanel')}
            </button>
          </div>
        </>
      )}

      {toast && (
        <div
          data-testid="toast"
          className="pointer-events-none fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded border border-[#c8ff4d]/40 bg-black/90 px-4 py-2 text-[11px] uppercase tracking-[0.1em] text-[#e9f5cf] shadow-[0_0_30px_rgba(200,255,77,0.15)]"
        >
          {toast}
        </div>
      )}

      <input
        ref={fileInputRef}
        data-testid="artboard-image-input"
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(event) => {
          handleFile(event.target.files?.[0])
          event.target.value = ''
        }}
      />
    </div>
  )
}
