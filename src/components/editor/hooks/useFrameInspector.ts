/** Estado y acciones del fondo del frame. */
import { useRef } from 'react'
import type { ChangeEvent } from 'react'
import { useEditorStore } from '@/state/editorStore'

export function useFrameInspector() {
  const frameBackground = useEditorStore((state) => state.frameBackground)
  const loadFrameImage = useEditorStore((state) => state.loadFrameImage)
  const setFrameBackgroundConfig = useEditorStore(
    (state) => state.setFrameBackgroundConfig,
  )
  const updateFrameBackground = useEditorStore((state) => state.updateFrameBackground)
  const clearFrameBackground = useEditorStore((state) => state.clearFrameBackground)
  const fileRef = useRef<HTMLInputElement>(null)

  const onFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (file) void loadFrameImage(file)
    event.target.value = ''
  }

  return {
    frameBackground,
    fileRef,
    loadFrameImage,
    setFrameBackgroundConfig,
    updateFrameBackground,
    clearFrameBackground,
    onFileChange,
  }
}
