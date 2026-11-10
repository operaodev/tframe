/** Estado y acciones de la barra de zoom. */
import { useState } from 'react'
import type { ChangeEvent, FocusEvent, KeyboardEvent } from 'react'
import { useEditorStore } from '@/state/editorStore'

export function useCanvasToolbar() {
  const zoom = useEditorStore((state) => state.zoom)
  const setZoom = useEditorStore((state) => state.setZoom)
  const setAutoFit = useEditorStore((state) => state.setAutoFit)
  const [zoomDraft, setZoomDraft] = useState('')
  const [zoomFocused, setZoomFocused] = useState(false)

  const commitZoom = () => {
    const parsed = Number(zoomDraft.replace('%', ''))
    if (Number.isFinite(parsed)) {
      setZoom(Math.max(10, Math.min(400, parsed)) / 100)
    }
    setZoomFocused(false)
  }

  return {
    zoom,
    zoomText: zoomFocused ? zoomDraft : `${Math.round(zoom * 100)}%`,
    zoomIn: () => setZoom(zoom * 1.15),
    zoomOut: () => setZoom(zoom / 1.15),
    fit: () => setAutoFit(true),
    onFocus: (event: FocusEvent<HTMLInputElement>) => {
      setZoomFocused(true)
      setZoomDraft(`${Math.round(zoom * 100)}`)
      event.currentTarget.select()
    },
    onChange: (event: ChangeEvent<HTMLInputElement>) => setZoomDraft(event.target.value),
    onBlur: commitZoom,
    onKeyDown: (event: KeyboardEvent<HTMLInputElement>) => {
      if (event.key === 'Enter') event.currentTarget.blur()
    },
  }
}
