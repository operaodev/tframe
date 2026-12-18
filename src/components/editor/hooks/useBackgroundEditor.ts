/** Borrador y acciones del editor de fondos de frame o capa. */
import { useEffect, useRef, useState } from 'react'
import type { BackgroundConfig, BackgroundRepeat, BackgroundSize } from '@/lib/types'
import { useEditorStore } from '@/state/editorStore'
import { DEFAULT_BACKGROUND } from '@/lib/background'

export function useBackgroundEditor(target: 'layer' | 'frame', layerId?: string) {
  const isFrame = target === 'frame'
  const background = useEditorStore((state) =>
    isFrame
      ? (state.frameBackground.source?.background ?? DEFAULT_BACKGROUND)
      : (state.layers.find((layer) => layer.id === layerId)?.source?.background ??
        DEFAULT_BACKGROUND),
  )
  const imageSize = useEditorStore((state) =>
    isFrame
      ? state.frameBackground.size
      : (state.layers.find((layer) => layer.id === layerId)?.backgroundSize ?? 'cover'),
  )
  const imageRepeat = useEditorStore((state) =>
    isFrame
      ? state.frameBackground.repeat
      : (state.layers.find((layer) => layer.id === layerId)?.backgroundRepeat ??
        'no-repeat'),
  )
  const imagePosition = useEditorStore((state) =>
    isFrame
      ? state.frameBackground.position
      : (state.layers.find((layer) => layer.id === layerId)?.backgroundPosition ??
        'center'),
  )
  const opacity = useEditorStore((state) =>
    isFrame
      ? state.frameBackground.opacity
      : (state.layers.find((layer) => layer.id === layerId)?.backgroundOpacity ?? 1),
  )
  const updateFrameBackground = useEditorStore((state) => state.updateFrameBackground)
  const setLayerBackgroundCss = useEditorStore((state) => state.setLayerBackgroundCss)
  const setLayerBackgroundOpacity = useEditorStore(
    (state) => state.setLayerBackgroundOpacity,
  )
  const setBackground = useEditorStore((state) => state.setBackground)
  const setFrameBackgroundConfig = useEditorStore(
    (state) => state.setFrameBackgroundConfig,
  )
  const loadImage = useEditorStore((state) => state.loadImage)
  const loadFrameImage = useEditorStore((state) => state.loadFrameImage)
  const clearLayerSource = useEditorStore((state) => state.clearLayerSource)
  const clearFrameBackground = useEditorStore((state) => state.clearFrameBackground)
  const sourceKind = useEditorStore((state) =>
    isFrame
      ? (state.frameBackground.source?.kind ?? null)
      : (state.layers.find((layer) => layer.id === layerId)?.source?.kind ?? null),
  )
  const [draft, setDraft] = useState<BackgroundConfig>(background)
  const draftRef = useRef(draft)
  const timerRef = useRef(0)

  useEffect(() => {
    draftRef.current = draft
  }, [draft])

  // Mantiene el borrador alineado cuando el fondo cambia fuera del editor.
  useEffect(() => {
    setDraft(background)
  }, [background])

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        window.clearTimeout(timerRef.current)
        timerRef.current = 0
        const state = useEditorStore.getState()
        const source = isFrame
          ? state.frameBackground.source
          : state.layers.find((layer) => layer.id === layerId)?.source
        // Solo se guarda si el destino sigue siendo un fondo generado.
        if (source?.kind === 'background') {
          if (isFrame) {
            void setFrameBackgroundConfig(draftRef.current)
          } else if (layerId) {
            void setBackground(draftRef.current, layerId)
          }
        }
      }
    }
  }, [layerId, isFrame, setBackground, setFrameBackgroundConfig])

  /** Cancela el guardado pendiente antes de cambiar de tipo de fondo. */
  const cancelPending = () => {
    if (timerRef.current) {
      window.clearTimeout(timerRef.current)
      timerRef.current = 0
    }
  }

  const applyImage = (file: File) => {
    if (!file.type.startsWith('image/')) return
    cancelPending()
    const task = isFrame ? loadFrameImage(file) : loadImage(file, layerId)
    void task.catch(() => undefined)
  }

  const clear = () => {
    cancelPending()
    if (isFrame) clearFrameBackground()
    else if (layerId) clearLayerSource(layerId)
  }

  /** Ajustes CSS del fondo de imagen (tamaño, repetición y posición). */
  const setImageCss = (patch: {
    size?: BackgroundSize
    repeat?: BackgroundRepeat
    position?: string
  }) => {
    if (isFrame) {
      updateFrameBackground({
        ...(patch.size ? { size: patch.size } : {}),
        ...(patch.repeat ? { repeat: patch.repeat } : {}),
        ...(patch.position ? { position: patch.position } : {}),
      })
    } else if (layerId) {
      setLayerBackgroundCss(layerId, {
        ...(patch.size ? { backgroundSize: patch.size } : {}),
        ...(patch.repeat ? { backgroundRepeat: patch.repeat } : {}),
        ...(patch.position ? { backgroundPosition: patch.position } : {}),
      })
    }
  }

  const setOpacity = (value: number) => {
    if (isFrame) updateFrameBackground({ opacity: value })
    else if (layerId) setLayerBackgroundOpacity(layerId, value)
  }

  const apply = (patch: Partial<BackgroundConfig>) => {
    const next = { ...draft, ...patch }
    setDraft(next)
    if (timerRef.current) window.clearTimeout(timerRef.current)
    timerRef.current = window.setTimeout(() => {
      timerRef.current = 0
      if (isFrame) {
        void setFrameBackgroundConfig(next)
      } else if (layerId) {
        void setBackground(next, layerId)
      }
    }, 60)
  }

  const sortedStops = [...draft.stops].sort(
    (first, second) => first.position - second.position,
  )
  const stopsCss = sortedStops
    .map(
      (stop) =>
        `${stop.color} ${Math.round(Math.max(0, Math.min(1, stop.position)) * 100)}%`,
    )
    .join(', ')
  const preview =
    draft.kind === 'color'
      ? draft.color
      : draft.mode === 'radial'
        ? `radial-gradient(circle at 50% 50%, ${stopsCss})`
        : `linear-gradient(${draft.angle}deg, ${stopsCss})`

  const addStop = () => {
    if (draft.stops.length >= 6) return
    const ordered = [...draft.stops].sort(
      (first, second) => first.position - second.position,
    )
    let bestGap = -1
    let position = 0.5
    for (let index = 0; index < ordered.length - 1; index += 1) {
      const gap = ordered[index + 1].position - ordered[index].position
      if (gap > bestGap) {
        bestGap = gap
        position = (ordered[index + 1].position + ordered[index].position) / 2
      }
    }
    apply({
      stops: [...draft.stops, { color: '#ffffff', position }],
    })
  }

  const updateStop = (index: number, patch: { color?: string; position?: number }) => {
    apply({
      stops: draft.stops.map((stop, stopIndex) =>
        stopIndex === index ? { ...stop, ...patch } : stop,
      ),
    })
  }

  const removeStop = (index: number) => {
    if (draft.stops.length <= 2) return
    apply({ stops: draft.stops.filter((_, stopIndex) => stopIndex !== index) })
  }

  return {
    draft,
    preview,
    sourceKind,
    imageSize,
    imageRepeat,
    imagePosition,
    opacity,
    apply,
    applyImage,
    clear,
    setImageCss,
    setOpacity,
    addStop,
    updateStop,
    removeStop,
  }
}
