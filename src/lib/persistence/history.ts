/** Historial de cambios con agrupación por gestos y transacciones. */
import { cloneProjectState } from '@/lib/persistence/serialize'
import { useEditorStore } from '@/state/editorStore'
import type { FrameBackground, LayerState, ProjectCanvas } from '@/lib/types'

interface Snapshot {
  canvas: ProjectCanvas
  frameBackground: FrameBackground
  layers: LayerState[]
}

const MAX_HISTORY = 80
let past: Snapshot[] = []
let future: Snapshot[] = []
let baseline: Snapshot = snapshot()
let timer = 0
let applying = false
let transactionActive = false
let transactionDirty = false
let transactionBaseline: Snapshot | null = null
let initialized = false

function snapshot(): Snapshot {
  const state = useEditorStore.getState()
  return cloneProjectState(state.canvas, state.frameBackground, state.layers)
}

function updateFlags(): void {
  useEditorStore.getState().setHistoryFlags(past.length > 0, future.length > 0)
}

function commit(): void {
  if (applying || transactionActive) return
  timer = 0
  const current = snapshot()
  past.push(baseline)
  if (past.length > MAX_HISTORY) past.shift()
  baseline = current
  future = []
  updateFlags()
}

export function beginHistoryTransaction(): void {
  if (applying || transactionActive) return
  flushHistory()
  transactionActive = true
  transactionDirty = false
  transactionBaseline = snapshot()
}

export function endHistoryTransaction(): void {
  if (!transactionActive) return
  transactionActive = false
  if (transactionDirty && transactionBaseline) {
    past.push(transactionBaseline)
    if (past.length > MAX_HISTORY) past.shift()
    baseline = snapshot()
    future = []
    updateFlags()
  }
  transactionBaseline = null
  transactionDirty = false
}

/**
 * Activa el historial global. Debe llamarse una sola vez al arrancar la app.
 * Agrupa los gestos de sliders/colores y escucha los cambios del store.
 */
export function initHistory(): void {
  if (initialized) return
  initialized = true

  useEditorStore.subscribe((state, previous) => {
    if (applying) return
    if (
      state.layers === previous.layers &&
      state.canvas === previous.canvas &&
      state.frameBackground === previous.frameBackground
    ) {
      return
    }
    if (transactionActive) {
      transactionDirty = true
      return
    }
    if (timer) window.clearTimeout(timer)
    timer = window.setTimeout(commit, 350)
  })

  if (typeof document === 'undefined') return

  const isAdjustableInput = (target: EventTarget | null): boolean =>
    target instanceof HTMLInputElement &&
    (target.type === 'range' || target.type === 'color')
  const finish = () => endHistoryTransaction()

  // Los controles range/color agrupan pointerdown -> pointerup en un solo paso.
  document.addEventListener(
    'pointerdown',
    (event) => {
      if (isAdjustableInput(event.target)) beginHistoryTransaction()
    },
    true,
  )
  document.addEventListener('pointerup', finish, true)
  document.addEventListener('pointercancel', finish, true)
  document.addEventListener(
    'change',
    (event) => {
      if (isAdjustableInput(event.target)) finish()
    },
    true,
  )
  document.addEventListener(
    'keydown',
    (event) => {
      if (
        isAdjustableInput(event.target) &&
        ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(
          event.key,
        )
      ) {
        beginHistoryTransaction()
      }
    },
    true,
  )
  document.addEventListener(
    'keyup',
    (event) => {
      if (isAdjustableInput(event.target)) finish()
    },
    true,
  )
}

export function resetHistory(): void {
  if (timer) window.clearTimeout(timer)
  timer = 0
  transactionActive = false
  transactionDirty = false
  transactionBaseline = null
  past = []
  future = []
  baseline = snapshot()
  updateFlags()
}

export function flushHistory(): void {
  if (timer) {
    window.clearTimeout(timer)
    commit()
  }
}

export function undo(): void {
  endHistoryTransaction()
  flushHistory()
  if (past.length === 0) return
  const current = snapshot()
  const previous = past.pop()!
  future.push(current)
  applying = true
  const state = useEditorStore.getState()
  const layer =
    previous.layers.find((item) => item.id === state.selectedLayerId) ??
    previous.layers[0]
  const pane =
    layer.panes.find((item) => item.id === state.selectedPaneId) ?? layer.panes[0]
  useEditorStore.setState({
    canvas: previous.canvas,
    frameBackground: previous.frameBackground,
    layers: previous.layers,
    selectedLayerId: layer.id,
    selectedPaneId: pane.id,
  })
  applying = false
  baseline = snapshot()
  updateFlags()
}

export function redo(): void {
  endHistoryTransaction()
  flushHistory()
  if (future.length === 0) return
  const current = snapshot()
  const next = future.pop()!
  past.push(current)
  applying = true
  const state = useEditorStore.getState()
  const layer =
    next.layers.find((item) => item.id === state.selectedLayerId) ?? next.layers[0]
  const pane =
    layer.panes.find((item) => item.id === state.selectedPaneId) ?? layer.panes[0]
  useEditorStore.setState({
    canvas: next.canvas,
    frameBackground: next.frameBackground,
    layers: next.layers,
    selectedLayerId: layer.id,
    selectedPaneId: pane.id,
  })
  applying = false
  baseline = snapshot()
  updateFlags()
}
