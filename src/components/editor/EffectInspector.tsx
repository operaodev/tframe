/** Inspector derecho del panel activo y sus efectos. */
import { useState } from 'react'
import { Dices, Eraser, Power, RotateCcw } from 'lucide-react'
import { useEditorStore } from '@/state/editorStore'
import { useI18n } from '@/i18n/useI18n'
import type { MessageKey } from '@/i18n/strings'
import {
  ColorField,
  NumberField,
  ResetButton,
  Section,
  SelectField,
  Toggle,
} from '@/components/ui/inspector-fields'
import { PresetGrid } from './inspector/PresetGrid'
import {
  DEFAULT_BRICK_PARAMS,
  DEFAULT_CRT_PARAMS,
  DEFAULT_EFFECT,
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
  BrickShape,
  CrtParams,
  EffectId,
  EffectParams,
  GlassParams,
  LedParams,
  PixelSortParams,
  SortDirection,
  TerminalEffect,
  ThermalParams,
} from '@/lib/types'

export function EffectInspector() {
  const { t } = useI18n()
  const layer = useEditorStore((state) =>
    state.layers.find((item) => item.id === state.selectedLayerId),
  )
  const selectedPaneId = useEditorStore((state) => state.selectedPaneId)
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
  const shapeMode = layer?.layout.shapeMode ?? 'independent'
  const sharedShapeEffect =
    layer?.layout.orientation === 'shape' && shapeMode !== 'independent'
  const selectedPaneIndex = visiblePanes.findIndex((item) => item.id === selectedPaneId)
  const paneIndex = sharedShapeEffect ? 0 : selectedPaneIndex
  const pane = paneIndex >= 0 ? visiblePanes[paneIndex] : null

  if (!pane) {
    return (
      <div
        data-testid="inspector-no-pane"
        className="rounded border border-dashed border-[#2b322d] p-4 text-center text-xs text-[#8d978f]"
      >
        {t('noPaneSelected')}
      </div>
    )
  }

  const effect = pane.effect
  const panelLabel = sharedShapeEffect
    ? t('singleEffect')
    : `${t('panel')} ${paneIndex + 1}`
  const filterName = effect
    ? t(EFFECT_DEFINITIONS[effect.filter].labelKey as MessageKey)
    : t('emptyPanel')
  const sharedHint = sharedShapeEffect ? (
    <div
      data-testid="shape-shared-hint"
      className="rounded border border-[#c8ff4d]/25 bg-[#c8ff4d]/5 p-2 text-[10px] leading-relaxed text-[#b7c0b7]"
    >
      {t('shapeSharedEffectHint')}
    </div>
  ) : null
  const filterSelect = (
    <label className="block">
      <span className="mb-1 block text-[10px] uppercase tracking-[0.14em] text-[#7f8a81]">
        {t('filter')}
      </span>
      <select
        data-testid="filter-type-select"
        value={effect?.filter ?? 'none'}
        onChange={(event) =>
          setPaneFilter(pane.id, event.target.value as EffectId | 'none')
        }
        className="term-input w-full"
      >
        <option value="none">{t('noFilter')}</option>
        <option value="pixelart">{t('filterPixelart')}</option>
        <option value="matrix">{t('filterMatrix')}</option>
        <option value="ascii">{t('filterAscii')}</option>
        <option value="pixelsort">{t('effectPixelsort')}</option>
        <option value="bricks">{t('effectBricks')}</option>
        <option value="led">{t('effectLed')}</option>
        <option value="glass">{t('effectGlass')}</option>
        <option value="thermal">{t('effectThermal')}</option>
        <option value="crt">{t('effectCrt')}</option>
        {layer?.layout.orientation === 'shape' && !sharedShapeEffect && (
          <option value="mask">{t('filterMask')}</option>
        )}
      </select>
    </label>
  )

  const header = (
    <div
      data-testid="inspector-panel-header"
      className="flex items-center justify-between gap-2"
    >
      <div>
        <h2 className="text-[10px] font-medium uppercase tracking-[0.22em] text-[#8d978f]">
          {t('inspector')}
        </h2>
        <div className="mt-1 flex items-center gap-1.5 text-[11px] text-[#d7ddd5]">
          <span
            className="h-1.5 w-1.5 rounded-full"
            style={{ background: effect?.fg ?? '#41604f' }}
          />
          {panelLabel}
        </div>
      </div>
      <span className="font-mono text-[9px] uppercase tracking-[0.12em] text-[#69736b]">
        {filterName}
      </span>
    </div>
  )

  // La opacidad del panel va siempre primero, antes que el efecto.
  const opacityControl = (
    <div className="rounded border border-[#252b27] bg-[#0c100e] p-3">
      <NumberField
        label={t('opacity')}
        testId="opacity-slider"
        value={pane.opacity ?? 1}
        min={0}
        max={1}
        step={0.01}
        defaultValue={1}
        format="percent"
        onChange={(opacity) => setPaneOpacity(pane.id, opacity)}
      />
    </div>
  )

  if (!effect) {
    return (
      <div
        data-testid="effect-inspector"
        data-state="empty"
        className="flex flex-col gap-5"
      >
        {header}
        {filterSelect}
        {sharedHint}
        <div
          data-testid="inspector-empty"
          className="rounded border border-dashed border-[#353d37] bg-[#0c100e] p-4 text-center"
        >
          <div className="mx-auto mb-2 flex h-8 w-8 items-center justify-center rounded border border-[#c8ff4d]/25 bg-[#c8ff4d]/5 text-[#9aa59c]">
            <Power size={15} />
          </div>
          <p className="text-[12px] text-[#d7ddd5]">{t('emptyPanel')}</p>
          <p className="mt-1 text-[10px] leading-relaxed text-[#7f8a81]">
            {t('selectFilterHint')}
          </p>
        </div>
      </div>
    )
  }

  if (effect.filter === 'mask') {
    return (
      <div
        data-testid="effect-inspector"
        data-state="mask"
        className="flex flex-col gap-5"
      >
        {header}
        {filterSelect}
        {opacityControl}
        {sharedHint}
        <div
          data-testid="mask-hint"
          className="rounded border border-[#c8ff4d]/25 bg-[#c8ff4d]/5 p-3 text-[11px] leading-relaxed text-[#b7c0b7]"
        >
          {t('maskHint')}
        </div>
        <Section title={t('panel')}>
          <button
            type="button"
            data-testid="clear-panel"
            onClick={() => clearPane(pane.id)}
            className="term-secondary-button text-[#e18b8b] hover:border-[#e18b8b]/50 hover:text-[#ffc0c0]"
          >
            <Eraser size={13} />
            {t('clearPanel')}
          </button>
        </Section>
      </div>
    )
  }

  const patch = (value: Partial<TerminalEffect>) => updateEffect(pane.id, value)
  const sortParams: PixelSortParams = {
    ...DEFAULT_PIXEL_SORT_PARAMS,
    ...(effect.params as Partial<PixelSortParams>),
  }
  const brickParams: BrickParams = {
    ...DEFAULT_BRICK_PARAMS,
    ...(effect.params as Partial<BrickParams>),
  }
  const ledParams: LedParams = {
    ...DEFAULT_LED_PARAMS,
    ...(effect.params as Partial<LedParams>),
  }
  const glassParams: GlassParams = {
    ...DEFAULT_GLASS_PARAMS,
    ...(effect.params as Partial<GlassParams>),
  }
  const thermalParams: ThermalParams = {
    ...DEFAULT_THERMAL_PARAMS,
    ...(effect.params as Partial<ThermalParams>),
  }
  const crtParams: CrtParams = {
    ...DEFAULT_CRT_PARAMS,
    ...(effect.params as Partial<CrtParams>),
  }
  const patchParams = (value: EffectParams) =>
    patch({ params: { ...effect.params, ...value } })

  const palettes = palettesForEffect(effect.filter)
  const defaultPalette = defaultPaletteForEffect(effect.filter)
  const activePalette =
    palettes.find((palette) => palette.id === effect.preset) ?? defaultPalette
  const referenceColors = activePalette
    ? {
        fg: activePalette.fg,
        bg: activePalette.bg,
        accent: activePalette.accent,
      }
    : paletteColorsForEffect(effect.filter)
  const hasPalettes = palettes.length > 0
  const colorFields: Array<'fg' | 'bg' | 'accent'> =
    effect.filter === 'bricks'
      ? ['bg']
      : effect.filter === 'pixelsort' ||
          effect.filter === 'glass' ||
          effect.filter === 'thermal' ||
          effect.filter === 'crt'
        ? []
        : ['fg', 'bg', 'accent']

  const paletteIsDefault =
    !defaultPalette ||
    (effect.preset === defaultPalette.id &&
      effect.fg === defaultPalette.fg &&
      effect.bg === defaultPalette.bg &&
      effect.accent === defaultPalette.accent)

  const defaultColumns = defaultColumnsFor(effect.filter)

  const commitSeed = () => {
    const parsed = Number(seedValue.trim())
    if (Number.isFinite(parsed)) {
      patch({ seed: Math.max(0, Math.round(parsed)) >>> 0 })
    } else {
      setSeedValue(String(effect.seed))
    }
    setSeedFocused(false)
  }

  return (
    <div
      data-testid="effect-inspector"
      data-state="active"
      className="flex flex-col gap-5"
    >
      {header}
      {filterSelect}
      {opacityControl}
      {sharedHint}

      {hasPalettes && (
        <Section
          title={t('presets')}
          action={
            <ResetButton
              label={t('presets')}
              testId="reset-palette"
              onClick={() =>
                defaultPalette && applyPresetToPane(pane.id, defaultPalette.id)
              }
              disabled={paletteIsDefault}
            />
          }
        >
          <PresetGrid
            palettes={palettes}
            activePreset={effect.preset}
            onSelect={(presetId) => applyPresetToPane(pane.id, presetId)}
          />
        </Section>
      )}

      {colorFields.length > 0 && (
        <Section title={t('colors')}>
          {colorFields.includes('fg') && (
            <ColorField
              label={t('foreground')}
              testId="color-fg"
              value={effect.fg}
              defaultValue={referenceColors.fg}
              onChange={(fg) => patch({ fg })}
            />
          )}
          {colorFields.includes('bg') && (
            <ColorField
              label={t('background')}
              testId="color-bg"
              value={effect.bg}
              defaultValue={referenceColors.bg}
              onChange={(bg) => patch({ bg })}
            />
          )}
          {colorFields.includes('accent') && (
            <ColorField
              label={t('accent')}
              testId="color-accent"
              value={effect.accent}
              defaultValue={referenceColors.accent}
              onChange={(accent) => patch({ accent })}
            />
          )}
        </Section>
      )}

      <Section title={t('effectParameters')}>
        {effect.filter !== 'glass' && (
          <>
            <NumberField
              label={t('density')}
              testId="density-slider"
              value={effect.columns}
              min={32}
              max={200}
              step={1}
              defaultValue={defaultColumns}
              format="int"
              onChange={(columns) => patch({ columns })}
            />
            <p className="text-[10px] leading-relaxed text-[#7f8a81]">
              {t('densityHint')}
            </p>
          </>
        )}

        {effect.filter === 'pixelsort' && (
          <div
            data-testid="effect-sort-controls"
            className="flex flex-col gap-3 border-t border-[#252b27] pt-3"
          >
            <SelectField<SortDirection>
              label={t('sortDirection')}
              testId="sort-direction"
              value={sortParams.direction}
              defaultValue={DEFAULT_PIXEL_SORT_PARAMS.direction}
              options={[
                { value: 'horizontal', label: t('sortHorizontal') },
                { value: 'vertical', label: t('sortVertical') },
              ]}
              onChange={(direction) => patchParams({ direction })}
            />
            <NumberField
              label={t('sortThreshold')}
              testId="sort-threshold"
              value={sortParams.threshold}
              min={0}
              max={1}
              step={0.01}
              defaultValue={DEFAULT_PIXEL_SORT_PARAMS.threshold}
              format="percent"
              onChange={(threshold) => patchParams({ threshold })}
            />
            <NumberField
              label={t('sortLength')}
              testId="sort-length"
              value={sortParams.length}
              min={0}
              max={1}
              step={0.01}
              defaultValue={DEFAULT_PIXEL_SORT_PARAMS.length}
              format="percent"
              onChange={(length) => patchParams({ length })}
            />
            <NumberField
              label={t('sortBands')}
              testId="sort-bands"
              value={sortParams.bands}
              min={0}
              max={1}
              step={0.01}
              defaultValue={DEFAULT_PIXEL_SORT_PARAMS.bands}
              format="percent"
              onChange={(bands) => patchParams({ bands })}
            />
            <NumberField
              label={t('sortDisplacement')}
              testId="sort-displacement"
              value={sortParams.displacement}
              min={0}
              max={1}
              step={0.01}
              defaultValue={DEFAULT_PIXEL_SORT_PARAMS.displacement}
              format="percent"
              onChange={(displacement) => patchParams({ displacement })}
            />
            <NumberField
              label={t('sortChroma')}
              testId="sort-chroma"
              value={sortParams.chroma}
              min={0}
              max={1}
              step={0.01}
              defaultValue={DEFAULT_PIXEL_SORT_PARAMS.chroma}
              format="percent"
              onChange={(chroma) => patchParams({ chroma })}
            />
          </div>
        )}

        {effect.filter === 'bricks' && (
          <div
            data-testid="effect-brick-controls"
            className="flex flex-col gap-3 border-t border-[#252b27] pt-3"
          >
            <SelectField<BrickShape>
              label={t('brickShape')}
              testId="brick-shape"
              value={brickParams.shape}
              defaultValue={DEFAULT_BRICK_PARAMS.shape}
              options={[
                { value: 'brick', label: t('shapeBrick') },
                { value: 'square', label: t('shapeSquare') },
                { value: 'octagon', label: t('shapeOctagon') },
                { value: 'hexagon', label: t('shapeHexagon') },
                { value: 'circle', label: t('shapeCircle') },
              ]}
              onChange={(shape) => patchParams({ shape })}
            />
            <NumberField
              label={t('brickGap')}
              testId="brick-gap"
              value={brickParams.gap}
              min={0}
              max={0.42}
              step={0.01}
              defaultValue={DEFAULT_BRICK_PARAMS.gap}
              format="percent"
              onChange={(gap) => patchParams({ gap })}
            />
            <NumberField
              label={t('brickBevel')}
              testId="brick-bevel"
              value={brickParams.bevel}
              min={0}
              max={1}
              step={0.01}
              defaultValue={DEFAULT_BRICK_PARAMS.bevel}
              format="percent"
              onChange={(bevel) => patchParams({ bevel })}
            />
            <NumberField
              label={t('brickVariation')}
              testId="brick-variation"
              value={brickParams.variation}
              min={0}
              max={1}
              step={0.01}
              defaultValue={DEFAULT_BRICK_PARAMS.variation}
              format="percent"
              onChange={(variation) => patchParams({ variation })}
            />
            {(brickParams.shape === 'brick' || brickParams.shape === 'square') && (
              <NumberField
                label={t('brickRadius')}
                testId="brick-radius"
                value={brickParams.radius}
                min={0}
                max={0.5}
                step={0.01}
                defaultValue={DEFAULT_BRICK_PARAMS.radius}
                format="percent"
                onChange={(radius) => patchParams({ radius })}
              />
            )}
            {brickParams.shape === 'brick' && (
              <Toggle
                label={t('brickOffset')}
                testId="brick-offset"
                checked={brickParams.offset}
                defaultValue={DEFAULT_BRICK_PARAMS.offset}
                onChange={(offset) => patchParams({ offset })}
              />
            )}
          </div>
        )}

        {effect.filter === 'led' && (
          <div
            data-testid="effect-led-controls"
            className="flex flex-col gap-3 border-t border-[#252b27] pt-3"
          >
            <NumberField
              label={t('ledDotSize')}
              testId="led-dot-size"
              value={ledParams.dotSize}
              min={0.15}
              max={1}
              step={0.01}
              defaultValue={DEFAULT_LED_PARAMS.dotSize}
              format="percent"
              onChange={(dotSize) => patchParams({ dotSize })}
            />
            <NumberField
              label={t('ledCutoff')}
              testId="led-cutoff"
              value={ledParams.cutoff}
              min={0}
              max={1}
              step={0.01}
              defaultValue={DEFAULT_LED_PARAMS.cutoff}
              format="percent"
              onChange={(cutoff) => patchParams({ cutoff })}
            />
          </div>
        )}

        {effect.filter === 'glass' && (
          <div
            data-testid="effect-glass-controls"
            className="flex flex-col gap-3 border-t border-[#252b27] pt-3"
          >
            <NumberField
              label={t('glassFragments')}
              testId="glass-fragments"
              value={glassParams.fragments}
              min={4}
              max={40}
              step={1}
              defaultValue={DEFAULT_GLASS_PARAMS.fragments}
              format="int"
              onChange={(fragments) => patchParams({ fragments })}
            />
            <NumberField
              label={t('glassJitter')}
              testId="glass-jitter"
              value={glassParams.jitter}
              min={0}
              max={1}
              step={0.01}
              defaultValue={DEFAULT_GLASS_PARAMS.jitter}
              format="percent"
              onChange={(jitter) => patchParams({ jitter })}
            />
            <NumberField
              label={t('glassBorder')}
              testId="glass-border"
              value={glassParams.border}
              min={0}
              max={2}
              step={0.05}
              defaultValue={DEFAULT_GLASS_PARAMS.border}
              onChange={(border) => patchParams({ border })}
            />
            <NumberField
              label={t('glassRefraction')}
              testId="glass-refraction"
              value={glassParams.refraction}
              min={0}
              max={0.2}
              step={0.005}
              defaultValue={DEFAULT_GLASS_PARAMS.refraction}
              format="percent"
              onChange={(refraction) => patchParams({ refraction })}
            />
            <NumberField
              label={t('glassBlur')}
              testId="glass-blur"
              value={glassParams.blur}
              min={0}
              max={1}
              step={0.01}
              defaultValue={DEFAULT_GLASS_PARAMS.blur}
              format="percent"
              onChange={(blur) => patchParams({ blur })}
            />
            <NumberField
              label={t('glassBlurVariation')}
              testId="glass-blur-variation"
              value={glassParams.blurVariation}
              min={0}
              max={1}
              step={0.01}
              defaultValue={DEFAULT_GLASS_PARAMS.blurVariation}
              format="percent"
              onChange={(blurVariation) => patchParams({ blurVariation })}
            />
            <ColorField
              label={t('glassColor')}
              testId="glass-tint"
              value={glassParams.tint}
              defaultValue={DEFAULT_GLASS_PARAMS.tint}
              onChange={(tint) => patchParams({ tint })}
            />
            <NumberField
              label={t('glassTint')}
              testId="glass-tint-strength"
              value={glassParams.tintStrength}
              min={0}
              max={1}
              step={0.01}
              defaultValue={DEFAULT_GLASS_PARAMS.tintStrength}
              format="percent"
              onChange={(tintStrength) => patchParams({ tintStrength })}
            />
          </div>
        )}

        {effect.filter === 'thermal' && (
          <div
            data-testid="effect-thermal-controls"
            className="flex flex-col gap-3 border-t border-[#252b27] pt-3"
          >
            <NumberField
              label={t('thermalSensitivity')}
              testId="thermal-sensitivity"
              value={thermalParams.sensitivity}
              min={0}
              max={1}
              step={0.01}
              defaultValue={DEFAULT_THERMAL_PARAMS.sensitivity}
              format="percent"
              onChange={(sensitivity) => patchParams({ sensitivity })}
            />
            <NumberField
              label={t('thermalBlur')}
              testId="thermal-blur"
              value={thermalParams.blur}
              min={0}
              max={1}
              step={0.01}
              defaultValue={DEFAULT_THERMAL_PARAMS.blur}
              format="percent"
              onChange={(blur) => patchParams({ blur })}
            />
          </div>
        )}

        {effect.filter === 'crt' && (
          <div
            data-testid="effect-crt-controls"
            className="flex flex-col gap-3 border-t border-[#252b27] pt-3"
          >
            <NumberField
              label={t('crtChromatic')}
              testId="crt-chromatic"
              value={crtParams.chromatic}
              min={0}
              max={1}
              step={0.01}
              defaultValue={DEFAULT_CRT_PARAMS.chromatic}
              format="percent"
              onChange={(chromatic) => patchParams({ chromatic })}
            />
            <NumberField
              label={t('crtMask')}
              testId="crt-mask"
              value={crtParams.mask}
              min={0}
              max={1}
              step={0.01}
              defaultValue={DEFAULT_CRT_PARAMS.mask}
              format="percent"
              onChange={(mask) => patchParams({ mask })}
            />
            <NumberField
              label={t('crtBloom')}
              testId="crt-bloom"
              value={crtParams.bloom}
              min={0}
              max={1}
              step={0.01}
              defaultValue={DEFAULT_CRT_PARAMS.bloom}
              format="percent"
              onChange={(bloom) => patchParams({ bloom })}
            />
            <NumberField
              label={t('crtVignette')}
              testId="crt-vignette"
              value={crtParams.vignette}
              min={0}
              max={1}
              step={0.01}
              defaultValue={DEFAULT_CRT_PARAMS.vignette}
              format="percent"
              onChange={(vignette) => patchParams({ vignette })}
            />
          </div>
        )}
      </Section>

      {effect.filter === 'ascii' && (
        <Section
          title={t('charset')}
          action={
            <ResetButton
              label={t('customCharset')}
              testId="reset-charset"
              onClick={() => patch({ customCharset: '' })}
              disabled={effect.customCharset.length === 0}
            />
          }
        >
          <label className="block">
            <span className="mb-1 block text-[10px] text-[#7f8a81]">
              {t('customCharset')}
            </span>
            <textarea
              data-testid="custom-charset"
              value={effect.customCharset}
              onChange={(event) =>
                patch({ customCharset: event.target.value.slice(0, 120) })
              }
              placeholder={t('customCharsetPlaceholder')}
              rows={2}
              className="term-input w-full resize-none font-mono"
            />
            <span className="mt-1 block text-[10px] leading-relaxed text-[#7f8a81]">
              {t('customCharsetHint')}
            </span>
          </label>
        </Section>
      )}

      {(effect.filter === 'ascii' ||
        effect.filter === 'matrix' ||
        effect.filter === 'pixelsort' ||
        effect.filter === 'bricks' ||
        effect.filter === 'thermal') && (
        <Section title={t('animation')}>
          {(effect.filter === 'ascii' || effect.filter === 'matrix') && (
            <>
              <Toggle
                label={t('randomGlyphs')}
                hint={t('randomGlyphsHint')}
                testId="random-glyphs-toggle"
                checked={effect.randomGlyphs}
                defaultValue={DEFAULT_EFFECT.randomGlyphs}
                onChange={(randomGlyphs) => patch({ randomGlyphs })}
              />
              <NumberField
                label={t('sparkleIntensity')}
                testId="sparkle-intensity"
                value={effect.sparkle}
                min={0}
                max={0.15}
                step={0.005}
                defaultValue={DEFAULT_EFFECT.sparkle}
                format="percent"
                onChange={(sparkle) => patch({ sparkle })}
              />
            </>
          )}

          {effect.filter === 'bricks' && (
            <>
              <Toggle
                label={t('brickAnimateSeed')}
                hint={t('brickAnimateSeedHint')}
                testId="brick-animate-seed"
                checked={brickParams.animateSeed}
                defaultValue={DEFAULT_BRICK_PARAMS.animateSeed}
                onChange={(animateSeed) => patchParams({ animateSeed })}
              />
              {brickParams.animateSeed && (
                <>
                  <NumberField
                    label={t('sparkleIntensity')}
                    testId="brick-motion"
                    value={brickParams.motion}
                    min={0}
                    max={1}
                    step={0.01}
                    defaultValue={DEFAULT_BRICK_PARAMS.motion}
                    format="percent"
                    onChange={(motion) => patchParams({ motion })}
                  />
                  <NumberField
                    label={t('sparkleSpeed')}
                    testId="sparkle-speed"
                    value={effect.sparkleSpeed}
                    min={0.25}
                    max={3}
                    step={0.05}
                    defaultValue={DEFAULT_EFFECT.sparkleSpeed}
                    onChange={(sparkleSpeed) => patch({ sparkleSpeed })}
                  />
                </>
              )}
            </>
          )}

          {effect.filter === 'thermal' && (
            <>
              <Toggle
                label={t('thermalAnimate')}
                testId="thermal-animate"
                checked={thermalParams.animate}
                defaultValue={DEFAULT_THERMAL_PARAMS.animate}
                onChange={(animate) => patchParams({ animate })}
              />
              {thermalParams.animate && (
                <>
                  <NumberField
                    label={t('thermalVariation')}
                    testId="thermal-variation"
                    value={thermalParams.variation}
                    min={0}
                    max={1}
                    step={0.01}
                    defaultValue={DEFAULT_THERMAL_PARAMS.variation}
                    format="percent"
                    onChange={(variation) => patchParams({ variation })}
                  />
                  <NumberField
                    label={t('thermalDuration')}
                    testId="thermal-duration"
                    value={thermalParams.duration}
                    min={0.5}
                    max={10}
                    step={0.1}
                    defaultValue={DEFAULT_THERMAL_PARAMS.duration}
                    onChange={(duration) => patchParams({ duration })}
                  />
                </>
              )}
            </>
          )}

          {(effect.filter === 'ascii' ||
            effect.filter === 'matrix' ||
            effect.filter === 'pixelsort') && (
            <NumberField
              label={t('sparkleSpeed')}
              testId="sparkle-speed"
              value={effect.sparkleSpeed}
              min={0.25}
              max={3}
              step={0.05}
              defaultValue={DEFAULT_EFFECT.sparkleSpeed}
              onChange={(sparkleSpeed) => patch({ sparkleSpeed })}
            />
          )}
        </Section>
      )}

      <Section title={t('commonAdjustments')}>
        <NumberField
          label={t('brightness')}
          testId="brightness-slider"
          value={effect.brightness}
          min={0.4}
          max={1.8}
          step={0.01}
          defaultValue={DEFAULT_EFFECT.brightness}
          onChange={(brightness) => patch({ brightness })}
        />
        <NumberField
          label={t('contrast')}
          testId="contrast-slider"
          value={effect.contrast}
          min={0.4}
          max={2}
          step={0.01}
          defaultValue={DEFAULT_EFFECT.contrast}
          onChange={(contrast) => patch({ contrast })}
        />
        <Toggle
          label={t('invert')}
          testId="invert-toggle"
          checked={effect.invert}
          defaultValue={DEFAULT_EFFECT.invert}
          onChange={(invert) => patch({ invert })}
        />
        <NumberField
          label={t('glow')}
          testId="glow-slider"
          value={effect.glow}
          min={0}
          max={1}
          step={0.01}
          defaultValue={DEFAULT_EFFECT.glow}
          format="percent"
          onChange={(glow) => patch({ glow })}
        />
        <NumberField
          label={t('scanlines')}
          testId="scanlines-slider"
          value={effect.scanlines}
          min={0}
          max={1}
          step={0.01}
          defaultValue={DEFAULT_EFFECT.scanlines}
          format="percent"
          onChange={(scanlines) => patch({ scanlines })}
        />
      </Section>

      <Section title={t('seed')}>
        <div className="flex items-center gap-2">
          <input
            data-testid="seed-input"
            type="text"
            inputMode="numeric"
            value={seedFocused ? seedValue : String(effect.seed)}
            onChange={(event) => setSeedValue(event.target.value)}
            onFocus={(event) => {
              setSeedFocused(true)
              setSeedValue(String(effect.seed))
              event.currentTarget.select()
            }}
            onBlur={commitSeed}
            onKeyDown={(event) => {
              if (event.key === 'Enter') event.currentTarget.blur()
              if (event.key === 'Escape') {
                setSeedValue(String(effect.seed))
                setSeedFocused(false)
                event.currentTarget.blur()
              }
            }}
            className="term-input min-w-0 flex-1 font-mono text-[11px]"
          />
          <button
            type="button"
            data-testid="randomize-seed"
            onClick={() => setEffectSeed(pane.id)}
            className="term-icon-button"
            title={t('randomize')}
          >
            <Dices size={15} />
          </button>
        </div>
      </Section>

      <Section title={t('panel')}>
        <button
          type="button"
          data-testid="reset-effect-defaults"
          onClick={() => resetPaneSettings(pane.id)}
          className="term-secondary-button"
        >
          <RotateCcw size={13} />
          {t('resetDefaults')}
        </button>
        <button
          type="button"
          data-testid="clear-panel"
          onClick={() => clearPane(pane.id)}
          className="term-secondary-button text-[#e18b8b] hover:border-[#e18b8b]/50 hover:text-[#ffc0c0]"
        >
          <Eraser size={13} />
          {t('clearPanel')}
        </button>
      </Section>
    </div>
  )
}
