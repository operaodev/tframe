/** Estado y acciones del panel de proyecto. */
import { useState } from 'react'
import { useEditorStore } from '@/state/editorStore'

const ASPECTS = [
  { label: '16:9', value: 16 / 9 },
  { label: '9:16', value: 9 / 16 },
  { label: '1:1', value: 1 },
  { label: '4:5', value: 4 / 5 },
  { label: '3:2', value: 3 / 2 },
]

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value))
}

export function useProjectPanel() {
  const canvas = useEditorStore((state) => state.canvas)
  const setCanvasSize = useEditorStore((state) => state.setCanvasSize)
  const setCanvasOpacity = useEditorStore((state) => state.setCanvasOpacity)
  const [widthDraft, setWidthDraft] = useState(String(canvas.width))
  const [heightDraft, setHeightDraft] = useState(String(canvas.height))
  const [focused, setFocused] = useState<'width' | 'height' | null>(null)

  const aspectValue = canvas.width / canvas.height
  const preset = ASPECTS.find((item) => Math.abs(item.value - aspectValue) < 0.005)

  const commitSize = () => {
    const width = Number(widthDraft)
    const height = Number(heightDraft)
    if (Number.isFinite(width) && Number.isFinite(height)) {
      setCanvasSize(clamp(width, 160, 4096), clamp(height, 160, 4096))
    } else {
      setWidthDraft(String(canvas.width))
      setHeightDraft(String(canvas.height))
    }
    setFocused(null)
  }

  const selectAspect = (value: string) => {
    const ratio = ASPECTS.find((item) => item.label === value)?.value
    if (!ratio) return
    const height = Math.round(canvas.width / ratio)
    setHeightDraft(String(height))
    setCanvasSize(canvas.width, height)
  }

  const reset = () => {
    setWidthDraft('1600')
    setHeightDraft('900')
    setCanvasSize(1600, 900)
    setCanvasOpacity(1)
  }

  return {
    aspects: ASPECTS,
    canvas,
    preset,
    widthDraft,
    heightDraft,
    focused,
    setWidthDraft,
    setHeightDraft,
    setFocused,
    commitSize,
    selectAspect,
    setCanvasOpacity,
    reset,
  }
}
