/** Estado de selección y atajos del shell del editor. */
import { useEffect } from 'react'
import { useEditorStore } from '@/state/editorStore'

export function useEditorShell() {
  const layers = useEditorStore((state) => state.layers)
  const selectedLayerId = useEditorStore((state) => state.selectedLayerId)
  const selectedPaneId = useEditorStore((state) => state.selectedPaneId)
  const selection = useEditorStore((state) => state.selection)
  const exportOpen = useEditorStore((state) => state.exportOpen)
  const loadImage = useEditorStore((state) => state.loadImage)

  const selectedLayer = layers.find((layer) => layer.id === selectedLayerId) ?? layers[0]
  const selectedPane = selectedLayer?.panes.find((pane) => pane.id === selectedPaneId)
  const showEffectInspector = selection === 'pane' && selectedPane !== undefined

  useEffect(() => {
    const onPaste = (event: ClipboardEvent) => {
      const items = event.clipboardData?.items
      if (!items) return
      for (const item of Array.from(items)) {
        if (item.type.startsWith('image/')) {
          const file = item.getAsFile()
          if (file) {
            event.preventDefault()
            void loadImage(file).catch(() => undefined)
            return
          }
        }
      }
    }
    window.addEventListener('paste', onPaste)
    return () => window.removeEventListener('paste', onPaste)
  }, [loadImage])

  return { selectedLayer, showEffectInspector, exportOpen }
}
