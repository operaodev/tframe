/** Lista, orden y acciones de las capas. */
import { useRef, useState } from 'react'
import type { ChangeEvent, DragEvent } from 'react'
import type { LayerState } from '@/lib/types'
import { useEditorStore } from '@/state/editorStore'

export function useLayersPanel() {
  const layers = useEditorStore((state) => state.layers)
  const selectedLayerId = useEditorStore((state) => state.selectedLayerId)
  const selectLayer = useEditorStore((state) => state.selectLayer)
  const addLayer = useEditorStore((state) => state.addLayer)
  const addImageLayer = useEditorStore((state) => state.addImageLayer)
  const duplicateLayer = useEditorStore((state) => state.duplicateLayer)
  const removeLayer = useEditorStore((state) => state.removeLayer)
  const reorderLayer = useEditorStore((state) => state.reorderLayer)
  const setLayerVisible = useEditorStore((state) => state.setLayerVisible)
  const fileRef = useRef<HTMLInputElement>(null)
  const [dragLayerId, setDragLayerId] = useState<string | null>(null)
  const [overLayerId, setOverLayerId] = useState<string | null>(null)

  const visualLayers = [...layers].reverse()

  const onDragStart = (event: DragEvent<HTMLDivElement>, layer: LayerState) => {
    setDragLayerId(layer.id)
    event.dataTransfer.effectAllowed = 'move'
    event.dataTransfer.setData('text/plain', layer.id)
  }

  const onDragOver = (event: DragEvent<HTMLDivElement>, layer: LayerState) => {
    event.preventDefault()
    event.dataTransfer.dropEffect = 'move'
    if (layer.id !== dragLayerId) setOverLayerId(layer.id)
  }

  const onDragLeave = (layer: LayerState) => {
    setOverLayerId((current) => (current === layer.id ? null : current))
  }

  const onDrop = (event: DragEvent<HTMLDivElement>, layer: LayerState) => {
    event.preventDefault()
    const sourceId = event.dataTransfer.getData('text/plain') || dragLayerId
    if (sourceId && sourceId !== layer.id) {
      reorderLayer(sourceId, layer.id)
    }
    setDragLayerId(null)
    setOverLayerId(null)
  }

  const onDragEnd = () => {
    setDragLayerId(null)
    setOverLayerId(null)
  }

  const onFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (file) void addImageLayer(file)
    event.target.value = ''
  }

  return {
    layers,
    visualLayers,
    selectedLayerId,
    dragLayerId,
    overLayerId,
    fileRef,
    selectLayer,
    addLayer,
    duplicateLayer,
    removeLayer,
    setLayerVisible,
    onDragStart,
    onDragOver,
    onDragLeave,
    onDrop,
    onDragEnd,
    onFileChange,
  }
}
