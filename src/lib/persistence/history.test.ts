import { beforeEach, describe, expect, it } from 'vitest'
import {
  beginHistoryTransaction,
  endHistoryTransaction,
  initHistory,
  redo,
  resetHistory,
  undo,
} from '@/lib/persistence/history'
import { useEditorStore } from '@/state/editorStore'

initHistory()

function currentWidth(): number {
  return useEditorStore.getState().layers[0].width
}

function layerId(): string {
  return useEditorStore.getState().layers[0].id
}

describe('historial de cambios', () => {
  beforeEach(() => {
    useEditorStore.getState().newProject()
    resetHistory()
  })

  it('agrupa todos los cambios de una transacción en un único paso', () => {
    const before = currentWidth()
    beginHistoryTransaction()
    useEditorStore.getState().setLayerTransform(layerId(), { width: 1200 })
    useEditorStore.getState().setLayerTransform(layerId(), { width: 1300 })
    useEditorStore.getState().setLayerTransform(layerId(), { width: 1400 })
    endHistoryTransaction()

    expect(currentWidth()).toBe(1400)
    undo()
    expect(currentWidth()).toBe(before)
    redo()
    expect(currentWidth()).toBe(1400)
  })

  it('mantiene separadas dos transacciones consecutivas', () => {
    const before = currentWidth()
    beginHistoryTransaction()
    useEditorStore.getState().setLayerTransform(layerId(), { width: 1200 })
    endHistoryTransaction()

    beginHistoryTransaction()
    useEditorStore.getState().setLayerTransform(layerId(), { width: 1300 })
    endHistoryTransaction()

    undo()
    expect(currentWidth()).toBe(1200)
    undo()
    expect(currentWidth()).toBe(before)
  })

  it('no añade pasos si la transacción no cambia el estado', () => {
    beginHistoryTransaction()
    endHistoryTransaction()

    expect(useEditorStore.getState().canUndo).toBe(false)
    undo()
    expect(currentWidth()).toBe(1600)
  })
})
