/** Tamaño del workspace, autoajuste y zoom del lienzo. */
import { useEffect, useRef, useState } from 'react'
import { useEditorStore } from '@/state/editorStore'

interface WorkspaceSize {
  width: number
  height: number
}

const EMPTY_SIZE: WorkspaceSize = { width: 0, height: 0 }

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value))
}

export function useArtboardWorkspace(canvasWidth: number, canvasHeight: number) {
  const zoom = useEditorStore((state) => state.zoom)
  const autoFit = useEditorStore((state) => state.autoFit)
  const setZoom = useEditorStore((state) => state.setZoom)
  const setAutoFit = useEditorStore((state) => state.setAutoFit)
  const workspaceRef = useRef<HTMLDivElement>(null)
  const artboardRef = useRef<HTMLDivElement>(null)
  const [workspace, setWorkspace] = useState<WorkspaceSize>(EMPTY_SIZE)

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
      (workspace.width - margin) / canvasWidth,
      (workspace.height - margin) / canvasHeight,
    )
    setZoom(clamp(fit, 0.1, 4), true)
  }, [autoFit, workspace, canvasWidth, canvasHeight, setZoom])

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

  return {
    workspaceRef,
    artboardRef,
    workspace,
    displayWidth: Math.max(1, Math.round(canvasWidth * zoom)),
    displayHeight: Math.max(1, Math.round(canvasHeight * zoom)),
  }
}
