/** Carga de archivos y drag & drop sobre el lienzo. */
import { useRef, useState } from 'react'
import type { DragEvent } from 'react'
import { useEditorStore } from '@/state/editorStore'
import { DEFAULT_BACKGROUND } from '@/lib/background'

export function useArtboardFiles(selectedLayerId: string | undefined) {
  const loadImage = useEditorStore((state) => state.loadImage)
  const setFrameBackgroundConfig = useEditorStore(
    (state) => state.setFrameBackgroundConfig,
  )
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [fileHover, setFileHover] = useState(false)

  const handleFile = (file: File | undefined) => {
    if (!file || !file.type.startsWith('image/')) return
    void loadImage(file, selectedLayerId).catch(() => undefined)
  }

  const handleFrameBackground = (kind: 'color' | 'gradient') => {
    void setFrameBackgroundConfig({ ...DEFAULT_BACKGROUND, kind }).catch(() => undefined)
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

  return {
    fileInputRef,
    fileHover,
    setFileHover,
    handleFile,
    handleFrameBackground,
    handleDragOverFiles,
    handleDrop,
  }
}
