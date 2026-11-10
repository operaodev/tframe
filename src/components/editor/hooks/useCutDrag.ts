/** Arrastre de cortes verticales, horizontales y diagonales. */
import { useRef, useState } from 'react'
import type { PointerEvent as ReactPointerEvent, RefObject } from 'react'
import type { LayerState } from '@/lib/types'
import { useEditorStore } from '@/state/editorStore'
import { beginHistoryTransaction, endHistoryTransaction } from '@/lib/persistence/history'

interface CutDragState {
  layerId: string
  index: number
  startCut: number
  startClientY: number
}

export function useCutDrag(
  layers: LayerState[],
  layerRefs: RefObject<Record<string, HTMLDivElement | null>>,
) {
  const updateCut = useEditorStore((state) => state.updateCut)
  const dragRef = useRef<CutDragState | null>(null)
  const [draggingCut, setDraggingCut] = useState<number | null>(null)

  const startCutDrag = (
    event: ReactPointerEvent<HTMLDivElement>,
    layer: LayerState,
    index: number,
  ) => {
    event.preventDefault()
    event.stopPropagation()
    event.currentTarget.setPointerCapture(event.pointerId)
    beginHistoryTransaction()
    dragRef.current = {
      layerId: layer.id,
      index,
      startCut: layer.layout.cuts[index],
      startClientY: event.clientY,
    }
    setDraggingCut(index)
  }

  const moveCutDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current
    if (!drag) return
    const layer = layers.find((item) => item.id === drag.layerId)
    if (!layer) return
    const bounds = layerRefs.current?.[layer.id]?.getBoundingClientRect()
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
    dragRef.current = null
    setDraggingCut(null)
    endHistoryTransaction()
  }

  const startDiagonalDrag = (
    event: ReactPointerEvent<HTMLDivElement>,
    layer: LayerState,
    index: number,
  ) => {
    event.preventDefault()
    event.stopPropagation()
    event.currentTarget.setPointerCapture(event.pointerId)
    beginHistoryTransaction()
    dragRef.current = {
      layerId: layer.id,
      index,
      startCut: layer.layout.cuts[index],
      startClientY: event.clientY,
    }
    setDraggingCut(index)
  }

  const moveDiagonal = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current
    if (!drag) return
    const layer = layers.find((item) => item.id === drag.layerId)
    if (!layer) return
    const bounds = layerRefs.current?.[layer.id]?.getBoundingClientRect()
    if (!bounds) return
    const delta = (event.clientY - drag.startClientY) / Math.max(1, bounds.height)
    updateCut(drag.index, drag.startCut + delta / 2)
  }

  return {
    draggingCut,
    startCutDrag,
    moveCutDrag,
    endCutDrag,
    startDiagonalDrag,
    moveDiagonal,
  }
}
