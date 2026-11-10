/** Datos derivados del lienzo: geometrías, composiciones y máscaras. */
import { useMemo } from 'react'
import type { CSSProperties } from 'react'
import type { LayerState, PaneGeometry } from '@/lib/types'
import { diagonalLine, getPaneGeometries } from '@/lib/layout/layout'
import { createLayerMaskDataUrl } from '@/lib/layout/shapeFade'
import { createLayerCompositeSource } from '@/lib/effects/SceneRenderer'

export function useArtboardData(
  layers: LayerState[],
  canvasWidth: number,
  canvasHeight: number,
  fps: number,
  selectedLayer: LayerState | undefined,
) {
  const dpr = useMemo(
    () =>
      typeof window === 'undefined' ? 1 : Math.min(window.devicePixelRatio || 1, 1.5),
    [],
  )

  const layerGeometries = useMemo(() => {
    const map = new Map<string, PaneGeometry[]>()
    for (const layer of layers) {
      map.set(
        layer.id,
        getPaneGeometries(
          layer.layout,
          layer.panes.map((pane) => pane.id),
        ),
      )
    }
    return map
  }, [layers])

  const compositeSources = useMemo(() => {
    const map = new Map<string, HTMLCanvasElement | null>()
    layers.forEach((layer, index) => {
      if (layer.source) return
      const hasEffect = layer.panes
        .slice(0, layer.layout.count)
        .some((pane) => pane.effect)
      if (!hasEffect) return
      map.set(
        layer.id,
        createLayerCompositeSource(
          layers.slice(0, index),
          canvasWidth,
          canvasHeight,
          layer,
          fps,
        ),
      )
    })
    return map
  }, [layers, canvasWidth, canvasHeight, fps])

  const maskStyles = useMemo(() => {
    const map = new Map<string, CSSProperties>()
    for (const layer of layers) {
      if (!layer.mask?.enabled) continue
      const dataUrl = createLayerMaskDataUrl({
        width: layer.width,
        height: layer.height,
        mask: layer.mask,
        maxWidth: 512,
      })
      if (!dataUrl) continue
      map.set(layer.id, {
        maskImage: `url("${dataUrl}")`,
        WebkitMaskImage: `url("${dataUrl}")`,
        maskSize: '100% 100%',
        WebkitMaskSize: '100% 100%',
        maskRepeat: 'no-repeat',
        WebkitMaskRepeat: 'no-repeat',
        maskPosition: 'center',
        WebkitMaskPosition: 'center',
      })
    }
    return map
  }, [layers])

  const selectedGeometries = useMemo(() => {
    if (!selectedLayer) return []
    return layerGeometries.get(selectedLayer.id) ?? []
  }, [selectedLayer, layerGeometries])

  const selectedDiagonalLines = useMemo(
    () =>
      selectedLayer &&
      selectedLayer.layout.orientation === 'diagonal' &&
      selectedLayer.layout.count > 1
        ? selectedLayer.layout.cuts.map((cut, index) => ({
            index,
            cut,
            line: diagonalLine(selectedLayer.layout.diagonalDirection, 2 * cut - 1),
          }))
        : [],
    [selectedLayer],
  )

  return {
    dpr,
    layerGeometries,
    compositeSources,
    maskStyles,
    selectedGeometries,
    selectedDiagonalLines,
  }
}
