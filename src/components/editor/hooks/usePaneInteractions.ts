/** Selección, drag & drop, menú contextual y acciones de paneles. */
import { useCallback, useEffect, useRef, useState } from 'react'
import type { MouseEvent as ReactMouseEvent, RefObject } from 'react'
import { PointerSensor, useSensor, useSensors } from '@dnd-kit/core'
import type {
  CollisionDetection,
  DragEndEvent,
  DragOverEvent,
  DragStartEvent,
} from '@dnd-kit/core'
import type { LayerState, PaneGeometry, PaneState } from '@/lib/types'
import { pointInPolygon } from '@/lib/layout/layout'
import { useEditorStore } from '@/state/editorStore'
import { useI18n } from '@/i18n/useI18n'

interface ContextMenuState {
  paneId: string
  x: number
  y: number
}

interface PaneInteractionOptions {
  layers: LayerState[]
  canvasWidth: number
  artboardRef: RefObject<HTMLDivElement | null>
  layerGeometries: Map<string, PaneGeometry[]>
  compositeSources: Map<string, HTMLCanvasElement | null>
  showToast: (message: string) => void
}

export function usePaneInteractions({
  layers,
  canvasWidth,
  artboardRef,
  layerGeometries,
  compositeSources,
  showToast,
}: PaneInteractionOptions) {
  const { t } = useI18n()
  const clipboard = useEditorStore((state) => state.clipboard)
  const selectPane = useEditorStore((state) => state.selectPane)
  const swapPaneEffects = useEditorStore((state) => state.swapPaneEffects)
  const clearPane = useEditorStore((state) => state.clearPane)
  const copyPane = useEditorStore((state) => state.copyPane)
  const pastePane = useEditorStore((state) => state.pastePane)

  const [hoveredPaneId, setHoveredPaneId] = useState<string | null>(null)
  const [dropTargetId, setDropTargetId] = useState<string | null>(null)
  const [activePaneId, setActivePaneId] = useState<string | null>(null)
  const [contextMenu, setContextMenu] = useState<ContextMenuState | null>(null)
  const suppressClickRef = useRef(false)
  const suppressClickTimerRef = useRef(0)

  useEffect(() => {
    return () => {
      if (suppressClickTimerRef.current) {
        window.clearTimeout(suppressClickTimerRef.current)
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

  const paneInfo = useCallback(
    (paneId: string) => {
      for (const layer of layers) {
        const visible = layer.panes.slice(0, layer.layout.count)
        const index = visible.findIndex((pane) => pane.id === paneId)
        if (index >= 0) return { layer, pane: visible[index], index }
      }
      return null
    },
    [layers],
  )

  const activePaneInfo = (() => {
    if (!activePaneId) return null
    return paneInfo(activePaneId)
  })()

  const contextInfo = contextMenu ? paneInfo(contextMenu.paneId) : null

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
  )

  const collisionDetection = useCallback<CollisionDetection>(
    ({ active, pointerCoordinates }) => {
      if (!pointerCoordinates) return []
      const bounds = artboardRef.current?.getBoundingClientRect()
      if (!bounds) return []
      const scale = bounds.width / Math.max(1, canvasWidth)
      const point = {
        x: (pointerCoordinates.x - bounds.left) / Math.max(0.001, scale),
        y: (pointerCoordinates.y - bounds.top) / Math.max(0.001, scale),
      }
      for (const layer of layers) {
        if (!layer.visible) continue
        if (!layer.source && !compositeSources.has(layer.id)) continue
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
    [artboardRef, canvasWidth, compositeSources, layerGeometries, layers],
  )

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

  const openContextMenu = (event: ReactMouseEvent<HTMLDivElement>, paneId: string) => {
    event.preventDefault()
    event.stopPropagation()
    selectPane(paneId)
    setContextMenu({ paneId, x: event.clientX, y: event.clientY })
  }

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

  return {
    clipboard,
    sensors,
    collisionDetection,
    hoveredPaneId,
    setHoveredPaneId,
    dropTargetId,
    activePaneInfo,
    contextMenu,
    setContextMenu,
    contextInfo,
    handleSelectPane,
    handleDndStart,
    handleDndOver,
    handleDndEnd,
    handleDndCancel,
    openContextMenu,
    handleClear,
    handleCopy,
    handlePaste,
  }
}
