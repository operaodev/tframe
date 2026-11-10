/** Acciones y estado del editor de máscara de capa. */
import { useRef, useState } from 'react'
import type { ChangeEvent } from 'react'
import { Circle, Heart, Star, Triangle } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { LayerMask, LayerMaskKind, ShapeKind } from '@/lib/types'
import { useEditorStore } from '@/state/editorStore'
import { useI18n } from '@/i18n/useI18n'

export interface MaskShapeOption {
  kind: Exclude<ShapeKind, 'custom'>
  Icon: LucideIcon
  label: string
}

export function useLayerMaskPanel(layerId: string, mask: LayerMask) {
  const { t } = useI18n()
  const setLayerMask = useEditorStore((state) => state.setLayerMask)
  const resetLayerMask = useEditorStore((state) => state.resetLayerMask)
  const loadLayerMask = useEditorStore((state) => state.loadLayerMask)
  const fileRef = useRef<HTMLInputElement>(null)
  const [error, setError] = useState<string | null>(null)

  const shapes: MaskShapeOption[] = [
    { kind: 'circle', Icon: Circle, label: t('shapeCircle') },
    { kind: 'star', Icon: Star, label: t('shapeStar') },
    { kind: 'triangle', Icon: Triangle, label: t('shapeTriangle') },
    { kind: 'heart', Icon: Heart, label: t('shapeHeart') },
  ]

  const setKind = (kind: LayerMaskKind) => {
    setLayerMask(layerId, { kind })
    if (kind === 'custom' && !mask.customMask) fileRef.current?.click()
  }

  const onFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (file) {
      void loadLayerMask(layerId, file)
        .then(() => setError(null))
        .catch(() => setError(t('shapeImageError')))
    }
    event.target.value = ''
  }

  return {
    shapes,
    fileRef,
    error,
    setKind,
    setLayerMask,
    resetLayerMask,
    onFileChange,
  }
}
