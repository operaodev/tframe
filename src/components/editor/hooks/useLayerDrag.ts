/** Arrastre y redimensionado de capas desde los handles del lienzo. */
import { useRef, useState } from 'react'
import type { PointerEvent as ReactPointerEvent } from 'react'
import type { LayerState } from '@/lib/types'
import { useEditorStore } from '@/state/editorStore'
import { beginHistoryTransaction, endHistoryTransaction } from '@/lib/persistence/history'

export type LayerDragMode = 'move' | 'n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw'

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

const MIN_LAYER_SIZE = 40

export const layerTransformHandles: Array<{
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

export function useLayerDrag(layers: LayerState[], zoom: number) {
  const selectLayer = useEditorStore((state) => state.selectLayer)
  const setLayerTransform = useEditorStore((state) => state.setLayerTransform)
  const layerRefs = useRef<Record<string, HTMLDivElement | null>>({})
  const dragRef = useRef<LayerDragState | null>(null)
  const [draggingLayer, setDraggingLayer] = useState(false)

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
    dragRef.current = {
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
    const drag = dragRef.current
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
    dragRef.current = null
    setDraggingLayer(false)
    endHistoryTransaction()
  }

  return {
    layerRefs,
    draggingLayer,
    startLayerDrag,
    moveLayerDrag,
    endLayerDrag,
    layerTransformHandles,
  }
}
