/** Estado y acciones de la barra superior. */
import { useRef } from 'react'
import type { ChangeEvent } from 'react'
import { useEditorStore } from '@/state/editorStore'
import { useI18n } from '@/i18n/useI18n'
import { redo, undo } from '@/lib/persistence/history'

export function useTopbar() {
  const { t, language, setLanguage } = useI18n()
  const selectedLayer = useEditorStore((state) =>
    state.layers.find((layer) => layer.id === state.selectedLayerId),
  )
  const projectName = useEditorStore((state) => state.projectName)
  const canUndo = useEditorStore((state) => state.canUndo)
  const canRedo = useEditorStore((state) => state.canRedo)
  const hasSource = useEditorStore(
    (state) =>
      state.frameBackground.source !== null || state.layers.some((layer) => layer.source),
  )
  const loadImage = useEditorStore((state) => state.loadImage)
  const setExportOpen = useEditorStore((state) => state.setExportOpen)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const sourceName =
    selectedLayer?.source?.name ?? (selectedLayer?.source ? t('background') : null)

  const onFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (file) void loadImage(file).catch(() => undefined)
    event.target.value = ''
  }

  return {
    language,
    setLanguage,
    projectName,
    sourceName,
    hasLayerSource: Boolean(selectedLayer?.source),
    hasSource,
    canUndo,
    canRedo,
    fileInputRef,
    undo: () => undo(),
    redo: () => redo(),
    saveVersion: () => window.dispatchEvent(new Event('tframe:save-version')),
    openFilePicker: () => fileInputRef.current?.click(),
    openExport: () => setExportOpen(true),
    onFileChange,
  }
}
