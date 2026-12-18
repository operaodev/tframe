/** Inspector de la capa seleccionada: fuente, fondo CSS, división y máscara. */
import { ImagePlus, Palette, Opacity, RotateCcw } from 'lucide-react'
import { useI18n } from '@/i18n/useI18n'
import { CheckboxField, RangeField, TextField } from '@/components/ui/inspector-fields'
import { BackgroundEditor } from '@/components/editor/BackgroundEditor'
import { LayerMaskPanel } from '@/components/editor/LayerMaskPanel'
import type { LayerState } from '@/lib/types'
import { useLayerInspector } from '@/components/editor/hooks/useLayerInspector'
import {
  useDimensionDraft,
  useNumericDraft,
} from '@/components/editor/hooks/useDraftInput'

function NumberInput({
  label,
  value,
  onChange,
  testId,
  onReset,
}: {
  label: string
  value: number
  onChange: (value: number) => void
  testId: string
  onReset?: () => void
}) {
  const draft = useNumericDraft(value, onChange)
  return (
    <label className="flex flex-col gap-1">
      <span className="block text-[10px] text-[#7f8a81]">{label}</span>
      <div className="flex items-center gap-1">
        <input
          data-testid={testId}
          type="text"
          inputMode="numeric"
          value={draft.text}
          onFocus={draft.onFocus}
          onChange={draft.onChange}
          onBlur={draft.onBlur}
          onKeyDown={draft.onKeyDown}
          className="term-input min-w-0 flex-1 font-mono text-[11px]"
        />
        {onReset && (
          <button
            type="button"
            data-testid={`${testId}-reset`}
            onClick={onReset}
            aria-label={`Restablecer ${label}`}
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded border border-[#2b322d] bg-[#151917] text-[#8d978f] transition hover:border-[#c8ff4d]/50 hover:text-[#eef7db]"
          >
            <RotateCcw size={11} />
          </button>
        )}
      </div>
    </label>
  )
}

function DimensionInput({
  label,
  value,
  total,
  unit,
  onChange,
  onUnitChange,
  onReset,
  testId,
}: {
  label: string
  value: number
  total: number
  unit: LayerState['widthUnit']
  onChange: (value: number) => void
  onUnitChange: (unit: LayerState['widthUnit']) => void
  onReset: () => void
  testId: string
}) {
  const draft = useDimensionDraft(value, total, unit, onChange)
  return (
    <label className="flex flex-col gap-1">
      <span className="block text-[10px] text-[#7f8a81]">{label}</span>
      <div className="flex items-center gap-1">
        <input
          data-testid={testId}
          type="text"
          inputMode="numeric"
          value={draft.text}
          onFocus={draft.onFocus}
          onChange={draft.onChange}
          onBlur={draft.onBlur}
          onKeyDown={draft.onKeyDown}
          className="term-input min-w-0 flex-1 font-mono text-[11px]"
        />
        <select
          data-testid={`${testId}-unit`}
          value={unit}
          onChange={(event) =>
            onUnitChange(event.target.value as LayerState['widthUnit'])
          }
          className="h-7 rounded border border-[#2b322d] bg-[#151917] px-1 font-mono text-[10px] text-[#b7c0b7] outline-none"
        >
          <option value="px">px</option>
          <option value="%">%</option>
        </select>
        <button
          type="button"
          data-testid={`${testId}-reset`}
          onClick={onReset}
          aria-label={`Restablecer ${label}`}
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded border border-[#2b322d] bg-[#151917] text-[#8d978f] transition hover:border-[#c8ff4d]/50 hover:text-[#eef7db]"
        >
          <RotateCcw size={11} />
        </button>
      </div>
    </label>
  )
}

export function LayerInspector({ layer }: { layer: LayerState }) {
  const { t } = useI18n()
  const {
    canvas,
    fileRef,
    setLayerName,
    setLayerOpacity,
    setLayerTransform,
    clearLayerSource,
    loadImage,
    useColorBackground,
    useGradientBackground,
    setSize,
  } = useLayerInspector(layer)

  return (
    <div
      data-testid="layer-inspector"
      className="flex flex-col gap-5 divide-y divide-[#252b27]"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 flex-col gap-1">
          <h2 className="text-[10px] font-medium uppercase tracking-[0.22em] text-[#8d978f]">
            {t('layers')}
          </h2>
          <div className="truncate text-[11px] text-[#d7ddd5]">{layer.name}</div>
        </div>
        <span className="font-mono text-[9px] uppercase tracking-[0.12em] text-[#69736b]">
          {`${layer.layout.count} ${layer.layout.count === 1 ? t('panel') : t('panes')}`}
        </span>
      </div>

      <TextField
        label={t('layerName')}
        testId="layer-name"
        value={layer.name}
        onChange={(name) => setLayerName(layer.id, name)}
      />

      <RangeField
        label={t('opacity')}
        testId="layer-opacity"
        value={layer.opacity}
        min={0}
        max={1}
        step={0.01}
        formatValue={(value) => `${Math.round(value * 100)}%`}
        onChange={(opacity) => setLayerOpacity(layer.id, opacity)}
      />
      <section className="flex flex-col gap-3">
        <h3 className="text-[10px] font-medium uppercase tracking-[0.2em] text-[#8d978f]">
          {t('layerTransform')}
        </h3>
        <div className="grid grid-cols-2 gap-2">
          <NumberInput
            label="X"
            testId="layer-x"
            value={layer.x}
            onChange={(x) => setLayerTransform(layer.id, { x })}
            onReset={() => setLayerTransform(layer.id, { x: 0 })}
          />
          <NumberInput
            label="Y"
            testId="layer-y"
            value={layer.y}
            onChange={(y) => setLayerTransform(layer.id, { y })}
            onReset={() => setLayerTransform(layer.id, { y: 0 })}
          />
          <DimensionInput
            label={t('width')}
            testId="layer-width"
            value={layer.width}
            total={canvas.width}
            unit={layer.widthUnit}
            onChange={(width) => setSize({ width: Math.max(40, width) })}
            onUnitChange={(widthUnit) => setLayerTransform(layer.id, { widthUnit })}
            onReset={() => setLayerTransform(layer.id, { width: canvas.width })}
          />
          <DimensionInput
            label={t('height')}
            testId="layer-height"
            value={layer.height}
            total={canvas.height}
            unit={layer.heightUnit}
            onChange={(height) => setSize({ height: Math.max(40, height) })}
            onUnitChange={(heightUnit) => setLayerTransform(layer.id, { heightUnit })}
            onReset={() => setLayerTransform(layer.id, { height: canvas.height })}
          />
        </div>
      </section>
      <section className="flex flex-col gap-3">
        <h3 className="text-[10px] font-medium uppercase tracking-[0.2em] text-[#8d978f]">
          {t('layerSource')}
        </h3>

        <div className="flex flex-col gap-3 divide-y divide-[#252b27]">
          {!layer.source && (
            <div className="flex flex-col gap-2">
              <button
                type="button"
                data-testid="layer-empty-image"
                onClick={() => fileRef.current?.click()}
                className="term-secondary-button"
              >
                <ImagePlus size={13} />
                {t('browse')}
              </button>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  data-testid="layer-empty-color"
                  onClick={useColorBackground}
                  className="term-secondary-button"
                >
                  <Palette size={13} />
                  {t('solidColor')}
                </button>
                <button
                  type="button"
                  data-testid="layer-empty-gradient"
                  onClick={useGradientBackground}
                  className="term-secondary-button"
                >
                  <Opacity size={13} />
                  {t('gradient')}
                </button>
              </div>
            </div>
          )}

          {layer.source?.kind === 'image' && (
            <div className="flex flex-col gap-2">
              <div className="truncate rounded border border-[#252b27] bg-[#101412] px-2 py-1.5 font-mono text-[10px] text-[#b7c0b7]">
                {layer.source.name ?? 'imagen'}
              </div>
              <div
                data-testid="layer-source-size"
                className="font-mono text-[9px] text-[#7f8a81]"
              >
                {t('sourceSize')}: {layer.source.width} × {layer.source.height}
              </div>
              <button
                type="button"
                data-testid="layer-change-image"
                onClick={() => fileRef.current?.click()}
                className="term-secondary-button"
              >
                <ImagePlus size={13} />
                {t('changeLayerImage')}
              </button>
              <CheckboxField
                label={t('preserveAspect')}
                testId="layer-lock-aspect"
                checked={layer.lockAspect}
                onChange={(lockAspect) => setLayerTransform(layer.id, { lockAspect })}
              />
              <div className="grid grid-cols-1 gap-2">
                <button
                  type="button"
                  data-testid="layer-change-to-background"
                  onClick={useGradientBackground}
                  className="term-secondary-button"
                >
                  <Palette size={13} />
                  {t('changeToBackground')}
                </button>
                <button
                  type="button"
                  data-testid="layer-clear-source"
                  onClick={() => clearLayerSource(layer.id)}
                  className="term-secondary-button"
                >
                  {t('clearLayerSource')}
                </button>
              </div>
            </div>
          )}

          {layer.source?.kind === 'background' && (
            <div className="flex flex-col gap-2">
              <div className="rounded border border-[#252b27] bg-[#101412] px-2 py-1.5 text-[10px] text-[#b7c0b7]">
                {layer.source.background?.kind === 'color'
                  ? t('solidColor')
                  : t('gradient')}
              </div>
              <button
                type="button"
                data-testid="layer-change-to-image"
                onClick={() => fileRef.current?.click()}
                className="term-secondary-button"
              >
                <ImagePlus size={13} />
                {t('changeToImage')}
              </button>
              <button
                type="button"
                data-testid="layer-clear-source"
                onClick={() => clearLayerSource(layer.id)}
                className="term-secondary-button"
              >
                {t('clearLayerSource')}
              </button>
            </div>
          )}
          <BackgroundEditor layerId={layer.id} inline key={layer.id} />
        </div>
      </section>

      <LayerMaskPanel layerId={layer.id} mask={layer.mask} />

      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        className="hidden"
        data-testid="layer-inspector-image-input"
        onChange={(event) => {
          const file = event.target.files?.[0]
          if (file) void loadImage(file, layer.id)
          event.target.value = ''
        }}
      />
    </div>
  )
}
