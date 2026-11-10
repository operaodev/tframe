/** Estado y acciones del inspector de capa. */
import { useRef } from 'react'
import type { LayerState } from '@/lib/types'
import { useEditorStore } from '@/state/editorStore'
import { DEFAULT_BACKGROUND } from '@/lib/background'

export function useLayerInspector(layer: LayerState) {
  const setLayerName = useEditorStore((state) => state.setLayerName)
  const setLayerOpacity = useEditorStore((state) => state.setLayerOpacity)
  const setLayerTransform = useEditorStore((state) => state.setLayerTransform)
  const setLayerBackgroundOpacity = useEditorStore(
    (state) => state.setLayerBackgroundOpacity,
  )
  const clearLayerSource = useEditorStore((state) => state.clearLayerSource)
  const setLayerBackgroundCss = useEditorStore((state) => state.setLayerBackgroundCss)
  const loadImage = useEditorStore((state) => state.loadImage)
  const setBackground = useEditorStore((state) => state.setBackground)
  const canvas = useEditorStore((state) => state.canvas)
  const fileRef = useRef<HTMLInputElement>(null)

  const sourceAspect = layer.source
    ? layer.source.width / Math.max(1, layer.source.height)
    : layer.width / Math.max(1, layer.height)

  const useColorBackground = () =>
    void setBackground(
      {
        ...(layer.source?.background ?? DEFAULT_BACKGROUND),
        kind: 'color',
      },
      layer.id,
    )

  const useGradientBackground = () =>
    void setBackground(
      {
        ...(layer.source?.background ?? DEFAULT_BACKGROUND),
        kind: 'gradient',
      },
      layer.id,
    )

  const setSize = (patch: { width?: number; height?: number }) => {
    if (layer.lockAspect) {
      if (patch.width) {
        setLayerTransform(layer.id, {
          width: patch.width,
          height: patch.width / sourceAspect,
        })
        return
      }
      if (patch.height) {
        setLayerTransform(layer.id, {
          height: patch.height,
          width: patch.height * sourceAspect,
        })
        return
      }
    }
    setLayerTransform(layer.id, patch)
  }

  return {
    canvas,
    fileRef,
    setLayerName,
    setLayerOpacity,
    setLayerTransform,
    setLayerBackgroundOpacity,
    setLayerBackgroundCss,
    clearLayerSource,
    loadImage,
    useColorBackground,
    useGradientBackground,
    setSize,
  }
}
