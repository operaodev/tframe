/** Refs y estado de drag & drop de un panel. */
import { useDraggable, useDroppable } from '@dnd-kit/core'

export function useDiagramPane(paneId: string) {
  const {
    attributes,
    listeners,
    setNodeRef: setDragRef,
    isDragging,
  } = useDraggable({ id: paneId })
  const { setNodeRef: setDropRef } = useDroppable({ id: paneId })

  return { attributes, listeners, setDragRef, setDropRef, isDragging }
}
