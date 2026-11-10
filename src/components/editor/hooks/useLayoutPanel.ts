/** Estado y acciones de la división de paneles. */
import { useEditorStore } from '@/state/editorStore'
import { MAX_PANES, equalCuts } from '@/lib/layout/layout'

export function useLayoutPanel() {
  const layer = useEditorStore((state) =>
    state.layers.find((item) => item.id === state.selectedLayerId),
  )
  const setPaneCount = useEditorStore((state) => state.setPaneCount)
  const setOrientation = useEditorStore((state) => state.setOrientation)
  const setDiagonalDirection = useEditorStore((state) => state.setDiagonalDirection)
  const updateCut = useEditorStore((state) => state.updateCut)
  const resetDistribution = useEditorStore((state) => state.resetDistribution)

  const layout = layer?.layout
  const counts = Array.from({ length: MAX_PANES }, (_, index) => index + 1)
  const isDiagonal = layout?.orientation === 'diagonal'
  const hasCuts = (layout?.count ?? 0) > 1
  const defaultCutFor = (index: number) => (layout ? equalCuts(layout.count)[index] : 0)

  return {
    layer,
    layout,
    counts,
    isDiagonal,
    hasCuts,
    defaultCutFor,
    setPaneCount,
    setOrientation,
    setDiagonalDirection,
    updateCut,
    resetDistribution,
  }
}
