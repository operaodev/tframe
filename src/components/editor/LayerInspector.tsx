/** Inspector de la capa seleccionada: fuente, fondo CSS, división y máscara. */
import { useRef, useState } from 'react'
import { ImagePlus, Palette, Opacity, RotateCcw } from 'lucide-react'
import { useEditorStore } from '@/state/editorStore'
import { useI18n } from '@/i18n/useI18n'
import { DEFAULT_BACKGROUND } from '@/lib/background'
import { BackgroundEditor } from '@/components/editor/BackgroundEditor'
import { LayerMaskPanel } from '@/components/editor/LayerMaskPanel'
import type { BackgroundRepeat, BackgroundSize, LayerState } from '@/lib/types'

function SelectInput({
  label,
  value,
  options,
  onChange,
  testId,
}: {
  label: string
  value: string
  options: Array<{ value: string; label: string }>
  onChange: (value: string) => void
  testId?: string
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-[10px] text-[#7f8a81]">{label}</span>
      <select
        data-testid={testId}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="term-input w-full"
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  )
}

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
  const [draft, setDraft] = useState(String(Math.round(value)))
  const [focused, setFocused] = useState(false)
  return (
    <label className="block">
      <span className="mb-1 block text-[10px] text-[#7f8a81]">{label}</span>
      <div className="flex items-center gap-1">
        <input
          data-testid={testId}
          type="text"
          inputMode="numeric"
          value={focused ? draft : String(Math.round(value))}
          onFocus={(event) => {
            setFocused(true)
            setDraft(String(Math.round(value)))
            event.currentTarget.select()
          }}
          onChange={(event) => setDraft(event.target.value)}
          onBlur={() => {
            const parsed = Number(draft)
            if (Number.isFinite(parsed)) onChange(parsed)
            setFocused(false)
          }}
          onKeyDown={(event) => {
            if (event.key === 'Enter') event.currentTarget.blur()
          }}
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
  const display = (pixels: number) =>
    unit === '%'
      ? String(Math.round((pixels / Math.max(1, total)) * 100))
      : String(Math.round(pixels))
  const [draft, setDraft] = useState(() => display(value))
  const [focused, setFocused] = useState(false)

  const commit = () => {
    const parsed = Number(draft)
    if (Number.isFinite(parsed)) {
      onChange(unit === '%' ? (parsed / 100) * total : parsed)
    }
    setFocused(false)
  }

  return (
    <label className="block">
      <span className="mb-1 block text-[10px] text-[#7f8a81]">{label}</span>
      <div className="flex items-center gap-1">
        <input
          data-testid={testId}
          type="text"
          inputMode="numeric"
          value={focused ? draft : display(value)}
          onFocus={(event) => {
            setFocused(true)
            setDraft(display(value))
            event.currentTarget.select()
          }}
          onChange={(event) => setDraft(event.target.value)}
          onBlur={commit}
          onKeyDown={(event) => {
            if (event.key === 'Enter') event.currentTarget.blur()
          }}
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
  const setLayerName = useEditorStore((state) => state.setLayerName)
  const setLayerOpacity = useEditorStore((state) => state.setLayerOpacity)
  const setLayerTransform = useEditorStore((state) => state.setLayerTransform)
  const setLayerBackgroundOpacity = useEditorStore(
    (state) => state.setLayerBackgroundOpacity,
  )
  const clearLayerSource = useEditorStore((state) => state.clearLayerSource)
  const setLayerBackgroundCss = useEditorStore((state) => state.setLayerBackgroundCss)
  const loadImage = useEditorStore((state) => state.loadImage)
  const setBackground = useEditorStore((state) => state.setBackground)
  const canvas = useEditorStore((state) => state.canvas)
  const fileRef = useRef<HTMLInputElement>(null)

  const sourceAspect = layer.source
    ? layer.source.width / Math.max(1, layer.source.height)
    : layer.width / Math.max(1, layer.height)

  const useColorBackground = () =>
    void setBackground(
      {
        ...(layer.source?.background ?? DEFAULT_BACKGROUND),
        kind: 'color',
      },
      layer.id,
    )

  const useGradientBackground = () =>
    void setBackground(
      {
        ...(layer.source?.background ?? DEFAULT_BACKGROUND),
        kind: 'gradient',
      },
      layer.id,
    )

  const setSize = (patch: { width?: number; height?: number }) => {
    if (layer.lockAspect) {
      if (patch.width) {
        setLayerTransform(layer.id, {
          width: patch.width,
          height: patch.width / sourceAspect,
        })
        return
      }
      if (patch.height) {
        setLayerTransform(layer.id, {
          height: patch.height,
          width: patch.height * sourceAspect,
        })
        return
      }
    }
    setLayerTransform(layer.id, patch)
  }

  return (
    <div data-testid="layer-inspector" className="flex flex-col gap-5">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-[10px] font-medium uppercase tracking-[0.22em] text-[#8d978f]">
            {t('layers')}
          </h2>
          <div className="mt-1 truncate text-[11px] text-[#d7ddd5]">{layer.name}</div>
        </div>
        <span className="font-mono text-[9px] uppercase tracking-[0.12em] text-[#69736b]">
          {`${layer.layout.count} ${layer.layout.count === 1 ? t('panel') : t('panes')}`}
        </span>
      </div>

      <label className="block">
        <span className="mb-1 block text-[10px] uppercase tracking-[0.14em] text-[#7f8a81]">
          {t('layerName')}
        </span>
        <input
          data-testid="layer-name"
          type="text"
          value={layer.name}
          onChange={(event) => setLayerName(layer.id, event.target.value)}
          className="term-input"
        />
      </label>

      <div className="flex flex-col gap-3">
        <label className="block">
          <div className="mb-1 flex items-center justify-between">
            <span className="text-[11px] text-[#b7c0b7]">{t('opacity')}</span>
            <span className="font-mono text-[10px] text-[#8d978f]">
              {Math.round(layer.opacity * 100)}%
            </span>
          </div>
          <input
            data-testid="layer-opacity"
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={layer.opacity}
            onChange={(event) => setLayerOpacity(layer.id, Number(event.target.value))}
            className="term-range w-full"
          />
        </label>
      </div>

      <section className="border-t border-[#252b27] pt-4">
        <h3 className="mb-3 text-[10px] font-medium uppercase tracking-[0.2em] text-[#8d978f]">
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

      <section className="border-t border-[#252b27] pt-4">
        <h3 className="mb-3 text-[10px] font-medium uppercase tracking-[0.2em] text-[#8d978f]">
          {t('layerSource')}
        </h3>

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
            <label className="flex cursor-pointer items-center justify-between gap-2">
              <span className="text-[11px] text-[#b7c0b7]">{t('preserveAspect')}</span>
              <input
                data-testid="layer-lock-aspect"
                type="checkbox"
                checked={layer.lockAspect}
                onChange={(event) =>
                  setLayerTransform(layer.id, {
                    lockAspect: event.target.checked,
                  })
                }
                className="term-checkbox"
              />
            </label>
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

        {layer.source && (
          <div className="mt-3 flex flex-col gap-2 border-t border-[#252b27] pt-3">
            <SelectInput
              label={t('backgroundSize')}
              testId="layer-background-size"
              value={layer.backgroundSize}
              options={[
                { value: 'cover', label: 'cover' },
                { value: 'contain', label: 'contain' },
                { value: 'auto', label: 'auto' },
              ]}
              onChange={(value) =>
                setLayerBackgroundCss(layer.id, {
                  backgroundSize: value as BackgroundSize,
                })
              }
            />
            <SelectInput
              label={t('backgroundRepeat')}
              testId="layer-background-repeat"
              value={layer.backgroundRepeat}
              options={[
                { value: 'no-repeat', label: 'no-repeat' },
                { value: 'repeat', label: 'repeat' },
                { value: 'repeat-x', label: 'repeat-x' },
                { value: 'repeat-y', label: 'repeat-y' },
              ]}
              onChange={(value) =>
                setLayerBackgroundCss(layer.id, {
                  backgroundRepeat: value as BackgroundRepeat,
                })
              }
            />
            <SelectInput
              label={t('backgroundPosition')}
              testId="layer-background-position"
              value={layer.backgroundPosition}
              options={[
                { value: 'center', label: 'center' },
                { value: 'top left', label: 'top left' },
                { value: 'top center', label: 'top center' },
                { value: 'top right', label: 'top right' },
                { value: 'center left', label: 'center left' },
                { value: 'center right', label: 'center right' },
                { value: 'bottom left', label: 'bottom left' },
                { value: 'bottom center', label: 'bottom center' },
                { value: 'bottom right', label: 'bottom right' },
              ]}
              onChange={(backgroundPosition) =>
                setLayerBackgroundCss(layer.id, { backgroundPosition })
              }
            />
            <label className="block">
              <div className="mb-1 flex items-center justify-between gap-2">
                <span className="text-[11px] text-[#b7c0b7]">
                  {t('backgroundOpacity')}
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="font-mono text-[10px] text-[#8d978f]">
                    {Math.round((layer.backgroundOpacity ?? 1) * 100)}%
                  </span>
                  <button
                    type="button"
                    data-testid="layer-background-opacity-reset"
                    onClick={() => setLayerBackgroundOpacity(layer.id, 1)}
                    aria-label={`Restablecer ${t('backgroundOpacity')}`}
                    className="flex h-5 w-5 items-center justify-center rounded text-[#7f8a81] hover:bg-[#c8ff4d]/10 hover:text-[#c8ff4d]"
                  >
                    <RotateCcw size={11} />
                  </button>
                </span>
              </div>
              <input
                data-testid="layer-background-opacity"
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={layer.backgroundOpacity ?? 1}
                onChange={(event) =>
                  setLayerBackgroundOpacity(layer.id, Number(event.target.value))
                }
                className="term-range w-full"
              />
            </label>
            {layer.source.kind === 'background' && (
              <BackgroundEditor layerId={layer.id} inline key={layer.id} />
            )}
          </div>
        )}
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
