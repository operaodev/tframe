import { useRef } from 'react'
import { Image as ImageIcon, Opacity, Palette, SquareOff, X, Plus } from 'lucide-react'
import { useI18n } from '@/i18n/useI18n'
import {
  ColorField,
  InlineSelectField,
  RangeField,
} from '@/components/ui/inspector-fields'
import { useBackgroundEditor } from '@/components/editor/hooks/useBackgroundEditor'

const SIZE_OPTIONS = ['cover', 'contain', 'auto'] as const
const REPEAT_OPTIONS = ['no-repeat', 'repeat', 'repeat-x', 'repeat-y'] as const
const POSITION_OPTIONS = [
  'center',
  'top left',
  'top center',
  'top right',
  'center left',
  'center right',
  'bottom left',
  'bottom center',
  'bottom right',
] as const

export function BackgroundEditor({
  layerId,
  target = 'layer',
  onClose,
  testId = 'background-editor',
}: {
  layerId?: string
  target?: 'layer' | 'frame'
  onClose?: () => void
  inline?: boolean
  testId?: string
}) {
  const { t } = useI18n()
  const {
    draft,
    sourceKind,
    imageSize,
    imageRepeat,
    imagePosition,
    opacity,
    apply,
    applyImage,
    clear,
    setImageCss,
    setOpacity,
    addStop,
    updateStop,
    removeStop,
  } = useBackgroundEditor(target, layerId)
  const fileRef = useRef<HTMLInputElement>(null)

  // Sin fuente no hay fondo activo; el tipo real lo marca la fuente cargada.
  const activeKind =
    sourceKind === 'image' ? 'image' : sourceKind === 'background' ? draft.kind : null

  const kindOptions = [
    {
      id: 'none',
      label: t('none'),
      testId: 'background-kind-none',
      icon: SquareOff,
      active: activeKind === null,
      onClick: clear,
    },
    {
      id: 'image',
      label: t('image'),
      testId: 'background-kind-image',
      icon: ImageIcon,
      active: activeKind === 'image',
      onClick: () => fileRef.current?.click(),
    },
    {
      id: 'color',
      label: t('solidColor'),
      testId: 'background-kind-color',
      icon: Palette,
      active: activeKind === 'color',
      onClick: () => apply({ kind: 'color' }),
    },
    {
      id: 'gradient',
      label: t('gradient'),
      testId: 'background-kind-gradient',
      icon: Opacity,
      active: activeKind === 'gradient',
      onClick: () => apply({ kind: 'gradient' }),
    },
  ]

  return (
    <div data-testid={testId} className="flex w-full flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-[10px] font-medium uppercase tracking-[0.2em] text-[#8d978f]">
          {t('background')}
        </h3>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label={t('close')}
            className="flex h-6 w-6 items-center justify-center rounded border border-[#2b322d] bg-[#151917] text-[#9aa59c] transition hover:border-[#c8ff4d]/50 hover:text-[#eef7db]"
          >
            <X size={13} />
          </button>
        )}
      </div>

      <div className="flex items-center justify-between gap-2">
        <span className="shrink-0 text-[10px] text-[#7f8a81]">{t('backgroundType')}</span>
        <div className="flex items-center gap-1 rounded-xl border border-[#2b322d] bg-[#1b201d] p-1">
          {kindOptions.map(({ id, label, testId, icon: Icon, active, onClick }) => (
            <button
              key={id}
              type="button"
              data-testid={testId}
              onClick={onClick}
              aria-label={label}
              aria-pressed={active}
              title={label}
              className={`flex h-8 w-8 items-center justify-center rounded-lg transition ${
                active
                  ? 'bg-[#0b0e0c] text-[#eef7db]'
                  : 'text-[#8d978f] hover:bg-[#232a25] hover:text-[#eef7db]'
              }`}
            >
              <Icon size={15} strokeWidth={1.8} />
            </button>
          ))}
        </div>
      </div>

      <input
        ref={fileRef}
        data-testid="background-kind-input"
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0]
          if (file) applyImage(file)
          event.target.value = ''
        }}
      />

      <div className="flex flex-col gap-3">
        {activeKind === 'image' && (
          <div className="flex flex-col gap-2.5">
            <InlineSelectField
              label={t('backgroundSize')}
              testId="background-image-size"
              value={imageSize}
              options={SIZE_OPTIONS.map((value) => ({ value, label: value }))}
              onChange={(size) => setImageCss({ size })}
            />

            <InlineSelectField
              label={t('backgroundPosition')}
              testId="background-image-position"
              value={imagePosition}
              options={POSITION_OPTIONS.map((value) => ({ value, label: value }))}
              onChange={(position) => setImageCss({ position })}
            />

            <InlineSelectField
              label={t('backgroundRepeat')}
              testId="background-image-repeat"
              value={imageRepeat}
              options={REPEAT_OPTIONS.map((value) => ({ value, label: value }))}
              onChange={(repeat) => setImageCss({ repeat })}
            />
          </div>
        )}

        {activeKind === 'color' && (
          <ColorField
            label={t('backgroundColor')}
            value={draft.color}
            onChange={(color) => apply({ color })}
          />
        )}

        {activeKind === 'gradient' && (
          <div className="flex flex-col gap-3">
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                data-testid="background-mode-linear"
                onClick={() => apply({ mode: 'linear' })}
                className={`rounded border py-1.5 text-[10px] transition ${
                  draft.mode === 'linear'
                    ? 'border-[#c8ff4d]/70 bg-[#c8ff4d]/15 text-[#eef7db]'
                    : 'border-[#2b322d] bg-[#151917] text-[#9aa59c] hover:border-[#c8ff4d]/40'
                }`}
              >
                {t('gradientLinear')}
              </button>
              <button
                type="button"
                data-testid="background-mode-radial"
                onClick={() => apply({ mode: 'radial' })}
                className={`rounded border py-1.5 text-[10px] transition ${
                  draft.mode === 'radial'
                    ? 'border-[#c8ff4d]/70 bg-[#c8ff4d]/15 text-[#eef7db]'
                    : 'border-[#2b322d] bg-[#151917] text-[#9aa59c] hover:border-[#c8ff4d]/40'
                }`}
              >
                {t('gradientRadial')}
              </button>
            </div>

            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] uppercase tracking-[0.14em] text-[#8d978f]">
                {t('gradientStops')}
              </span>
              <button
                type="button"
                data-testid="background-add-stop"
                onClick={addStop}
                disabled={draft.stops.length >= 6}
                aria-label={t('addStop')}
                title={t('addStop')}
                className="flex h-6 w-6 items-center justify-center rounded border border-[#2b322d] bg-[#151917] text-[#b7c0b7] transition hover:border-[#c8ff4d]/50 hover:text-[#eef7db] disabled:opacity-35"
              >
                <Plus size={12} />
              </button>
            </div>

            {draft.stops.map((stop, index) => (
              <div
                key={index}
                className="flex items-start gap-2 rounded border border-[#252b27] bg-[#101412] p-2"
              >
                <div className="flex min-w-0 flex-1 flex-col gap-2">
                  <ColorField
                    label={`${t('gradientStops')} ${index + 1}`}
                    value={stop.color}
                    onChange={(color) => updateStop(index, { color })}
                  />
                  <div className="flex items-center gap-2">
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.01}
                      value={stop.position}
                      onChange={(event) =>
                        updateStop(index, {
                          position: Number(event.target.value),
                        })
                      }
                      className="term-range min-w-0 flex-1"
                    />
                    <span className="w-9 text-right font-mono text-[9px] text-[#8d978f]">
                      {Math.round(stop.position * 100)}%
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => removeStop(index)}
                  disabled={draft.stops.length <= 2}
                  aria-label={t('removeStop')}
                  className="flex h-5 w-5 shrink-0 items-center justify-center rounded border border-[#2b322d] bg-[#151917] text-[#9aa59c] transition hover:border-[#e18b8b]/50 hover:text-[#ffc0c0] disabled:opacity-30"
                >
                  <X size={12} />
                </button>
              </div>
            ))}

            {draft.mode === 'linear' && (
              <RangeField
                label={t('gradientAngle')}
                min={0}
                max={360}
                step={1}
                value={draft.angle}
                formatValue={(value) => `${Math.round(value)}°`}
                onChange={(angle) => apply({ angle })}
              />
            )}
          </div>
        )}

        {sourceKind !== null && (
          <RangeField
            label={t('backgroundOpacity')}
            testId={
              target === 'frame' ? 'frame-background-opacity' : 'layer-background-opacity'
            }
            resetTestId={
              target === 'frame'
                ? 'frame-background-opacity-reset'
                : 'layer-background-opacity-reset'
            }
            value={opacity}
            min={0}
            max={1}
            step={0.01}
            defaultValue={1}
            onReset={() => setOpacity(1)}
            formatValue={(value) => `${Math.round(value * 100)}%`}
            onChange={setOpacity}
          />
        )}
      </div>
    </div>
  )
}
