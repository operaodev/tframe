/** Estado, parámetros y acciones del inspector de efecto. */
import { useState } from 'react'
import type { ChangeEvent, FocusEvent, KeyboardEvent } from 'react'
import { useEditorStore } from '@/state/editorStore'
import { useI18n } from '@/i18n/useI18n'
import type { MessageKey } from '@/i18n/strings'
import {
  DEFAULT_BRICK_PARAMS,
  DEFAULT_CRT_PARAMS,
  DEFAULT_GLASS_PARAMS,
  DEFAULT_LED_PARAMS,
  DEFAULT_PIXEL_SORT_PARAMS,
  DEFAULT_THERMAL_PARAMS,
  defaultColumnsFor,
  defaultPaletteForEffect,
  paletteColorsForEffect,
  palettesForEffect,
} from '@/lib/ascii/presets'
import { EFFECT_DEFINITIONS } from '@/lib/effects/registry'
import type {
  BrickParams,
  CrtParams,
  EffectParams,
  GlassParams,
  LedParams,
  PixelSortParams,
  TerminalEffect,
  ThermalParams,
} from '@/lib/types'

const FALLBACK_COLORS = { fg: '#c8ff4d', bg: '#0b0e0c', accent: '#ffffff' }

export function useEffectInspector() {
  const { t } = useI18n()
  const layer = useEditorStore((state) =>
    state.layers.find((item) => item.id === state.selectedLayerId),
  )
  const selectedPaneId = useEditorStore((state) => state.selectedPaneId)
  const selectLayer = useEditorStore((state) => state.selectLayer)
  const updateEffect = useEditorStore((state) => state.updateEffect)
  const setPaneFilter = useEditorStore((state) => state.setPaneFilter)
  const setEffectSeed = useEditorStore((state) => state.setEffectSeed)
  const setPaneOpacity = useEditorStore((state) => state.setPaneOpacity)
  const applyPresetToPane = useEditorStore((state) => state.applyPresetToPane)
  const resetPaneSettings = useEditorStore((state) => state.resetPaneSettings)
  const clearPane = useEditorStore((state) => state.clearPane)
  const [seedValue, setSeedValue] = useState('')
  const [seedFocused, setSeedFocused] = useState(false)

  const visiblePanes = layer ? layer.panes.slice(0, layer.layout.count) : []
  const paneIndex = visiblePanes.findIndex((item) => item.id === selectedPaneId)
  const pane = paneIndex >= 0 ? visiblePanes[paneIndex] : null
  const effect = pane?.effect ?? null
  const params = effect?.params ?? {}

  const panelLabel = pane ? `${t('panel')} ${paneIndex + 1}` : ''
  const filterName = effect
    ? t(EFFECT_DEFINITIONS[effect.filter].labelKey as MessageKey)
    : t('emptyPanel')

  const patch = (value: Partial<TerminalEffect>) => {
    if (pane) updateEffect(pane.id, value)
  }
  const patchParams = (value: EffectParams) => {
    if (effect) patch({ params: { ...effect.params, ...value } })
  }

  const sortParams: PixelSortParams = {
    ...DEFAULT_PIXEL_SORT_PARAMS,
    ...(params as Partial<PixelSortParams>),
  }
  const brickParams: BrickParams = {
    ...DEFAULT_BRICK_PARAMS,
    ...(params as Partial<BrickParams>),
  }
  const ledParams: LedParams = {
    ...DEFAULT_LED_PARAMS,
    ...(params as Partial<LedParams>),
  }
  const glassParams: GlassParams = {
    ...DEFAULT_GLASS_PARAMS,
    ...(params as Partial<GlassParams>),
  }
  const thermalParams: ThermalParams = {
    ...DEFAULT_THERMAL_PARAMS,
    ...(params as Partial<ThermalParams>),
  }
  const crtParams: CrtParams = {
    ...DEFAULT_CRT_PARAMS,
    ...(params as Partial<CrtParams>),
  }

  const palettes = effect ? palettesForEffect(effect.filter) : []
  const defaultPalette = effect ? defaultPaletteForEffect(effect.filter) : null
  const activePalette =
    effect && (palettes.find((palette) => palette.id === effect.preset) ?? defaultPalette)
  const referenceColors = effect
    ? activePalette
      ? {
          fg: activePalette.fg,
          bg: activePalette.bg,
          accent: activePalette.accent,
        }
      : paletteColorsForEffect(effect.filter)
    : FALLBACK_COLORS
  const hasPalettes = palettes.length > 0
  const colorFields: Array<'fg' | 'bg' | 'accent'> = !effect
    ? []
    : effect.filter === 'bricks'
      ? ['bg']
      : effect.filter === 'pixelsort' ||
          effect.filter === 'glass' ||
          effect.filter === 'thermal' ||
          effect.filter === 'crt'
        ? []
        : ['fg', 'bg', 'accent']

  const paletteIsDefault =
    !effect ||
    !defaultPalette ||
    (effect.preset === defaultPalette.id &&
      effect.fg === defaultPalette.fg &&
      effect.bg === defaultPalette.bg &&
      effect.accent === defaultPalette.accent)

  const defaultColumns = effect ? defaultColumnsFor(effect.filter) : 0

  const commitSeed = () => {
    if (!effect) return
    const parsed = Number(seedValue.trim())
    if (Number.isFinite(parsed)) {
      patch({ seed: Math.max(0, Math.round(parsed)) >>> 0 })
    } else {
      setSeedValue(String(effect.seed))
    }
    setSeedFocused(false)
  }

  const seedText = seedFocused ? seedValue : effect ? String(effect.seed) : ''

  const onSeedFocus = (event: FocusEvent<HTMLInputElement>) => {
    if (!effect) return
    setSeedFocused(true)
    setSeedValue(String(effect.seed))
    event.currentTarget.select()
  }

  const onSeedKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') event.currentTarget.blur()
    if (event.key === 'Escape') {
      if (effect) setSeedValue(String(effect.seed))
      setSeedFocused(false)
      event.currentTarget.blur()
    }
  }

  return {
    layer,
    pane,
    paneIndex,
    effect,
    panelLabel,
    filterName,
    seedText,
    commitSeed,
    onSeedFocus,
    onSeedChange: (event: ChangeEvent<HTMLInputElement>) =>
      setSeedValue(event.target.value),
    onSeedKeyDown,
    patch,
    patchParams,
    sortParams,
    brickParams,
    ledParams,
    glassParams,
    thermalParams,
    crtParams,
    palettes,
    defaultPalette,
    referenceColors,
    hasPalettes,
    colorFields,
    paletteIsDefault,
    defaultColumns,
    selectLayer,
    setPaneFilter,
    setEffectSeed,
    setPaneOpacity,
    applyPresetToPane,
    resetPaneSettings,
    clearPane,
  }
}
