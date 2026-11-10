/** Controles de la máscara de capa: forma, PNG o degradado from/via/to. */
import { useRef, useState } from 'react'
import { Circle, Heart, RotateCcw, Star, Triangle, Upload } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { useEditorStore } from '@/state/editorStore'
import { useI18n } from '@/i18n/useI18n'
import { NumberField, Section } from '@/components/ui/inspector-fields'
import type { LayerMask, LayerMaskKind, LayerMaskMode, ShapeKind } from '@/lib/types'

function PercentInput({
  label,
  value,
  onChange,
}: {
  label: string
  value: number
  onChange: (value: number) => void
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-[10px] text-[#7f8a81]">{label}</span>
      <input
        type="number"
        min={0}
        max={100}
        step={1}
        value={Math.round(value * 100)}
        onChange={(event) => {
          const parsed = Number(event.target.value)
          if (Number.isFinite(parsed)) onChange(parsed / 100)
        }}
        className="term-input w-full px-1.5 py-1 text-right font-mono text-[10px]"
      />
    </label>
  )
}

function buttonClass(active: boolean): string {
  return `flex-1 rounded border px-2 py-1.5 text-[9px] uppercase tracking-[0.08em] transition ${
    active
      ? 'border-[#c8ff4d]/70 bg-[#c8ff4d]/15 text-[#eef7db]'
      : 'border-[#2b322d] bg-[#151917] text-[#9aa59c] hover:border-[#c8ff4d]/40 hover:text-[#eef7db]'
  }`
}

export function LayerMaskPanel({ layerId, mask }: { layerId: string; mask: LayerMask }) {
  const { t } = useI18n()
  const setLayerMask = useEditorStore((state) => state.setLayerMask)
  const resetLayerMask = useEditorStore((state) => state.resetLayerMask)
  const loadLayerMask = useEditorStore((state) => state.loadLayerMask)
  const fileRef = useRef<HTMLInputElement>(null)
  const [error, setError] = useState<string | null>(null)

  const shapes: Array<{
    kind: Exclude<ShapeKind, 'custom'>
    Icon: LucideIcon
    label: string
  }> = [
    { kind: 'circle', Icon: Circle, label: t('shapeCircle') },
    { kind: 'star', Icon: Star, label: t('shapeStar') },
    { kind: 'triangle', Icon: Triangle, label: t('shapeTriangle') },
    { kind: 'heart', Icon: Heart, label: t('shapeHeart') },
  ]

  const setKind = (kind: LayerMaskKind) => {
    setLayerMask(layerId, { kind })
    if (kind === 'custom' && !mask.customMask) fileRef.current?.click()
  }

  return (
    <Section
      title={t('mask')}
      action={
        <button
          type="button"
          onClick={() => resetLayerMask(layerId)}
          title={t('maskReset')}
          aria-label={t('maskReset')}
          className="inline-flex h-5 w-5 items-center justify-center rounded text-[#7f8a81] transition hover:bg-[#c8ff4d]/10 hover:text-[#c8ff4d]"
        >
          <RotateCcw size={11} />
        </button>
      }
    >
      <label className="flex items-center justify-between gap-2 text-[11px] text-[#b7c0b7]">
        <span>{t('maskEnabled')}</span>
        <input
          type="checkbox"
          data-testid="layer-mask-enabled"
          checked={mask.enabled}
          onChange={(event) => setLayerMask(layerId, { enabled: event.target.checked })}
          className="term-checkbox"
        />
      </label>

      {mask.enabled && (
        <>
          <div className="flex gap-1.5">
            {(['shape', 'custom', 'gradient'] as const).map((kind) => (
              <button
                key={kind}
                type="button"
                data-testid={`layer-mask-kind-${kind}`}
                onClick={() => setKind(kind)}
                className={buttonClass(mask.kind === kind)}
              >
                {kind === 'shape'
                  ? t('maskShape')
                  : kind === 'custom'
                    ? t('maskCustom')
                    : t('maskGradient')}
              </button>
            ))}
          </div>

          {mask.kind === 'shape' && (
            <div className="grid grid-cols-4 gap-1.5">
              {shapes.map(({ kind, Icon, label }) => (
                <button
                  key={kind}
                  type="button"
                  data-testid={`layer-mask-shape-${kind}`}
                  onClick={() => setLayerMask(layerId, { shape: kind })}
                  title={label}
                  aria-label={label}
                  className={`inline-flex items-center justify-center rounded border py-2 transition ${
                    mask.shape === kind
                      ? 'border-[#c8ff4d]/70 bg-[#c8ff4d]/15 text-[#eef7db]'
                      : 'border-[#2b322d] bg-[#151917] text-[#9aa59c] hover:border-[#c8ff4d]/40 hover:text-[#eef7db]'
                  }`}
                >
                  <Icon size={14} />
                </button>
              ))}
            </div>
          )}

          {mask.kind === 'custom' && (
            <div className="flex flex-col gap-2">
              <button
                type="button"
                data-testid="layer-mask-upload"
                onClick={() => fileRef.current?.click()}
                className="term-secondary-button w-auto px-2.5"
              >
                <Upload size={12} />
                {t('maskUpload')}
              </button>
              {mask.customMask && (
                <div className="flex items-center gap-2 rounded border border-[#252b27] bg-[#101412] p-1.5">
                  <img
                    src={mask.customMask.dataUrl}
                    alt=""
                    className="h-8 w-8 rounded object-contain"
                  />
                  <span className="truncate font-mono text-[9px] text-[#8d978f]">
                    {mask.customMask.width} × {mask.customMask.height}
                  </span>
                </div>
              )}
              {error && <p className="text-[10px] text-[#e18b8b]">{error}</p>}
            </div>
          )}

          {mask.kind === 'gradient' && (
            <div className="flex flex-col gap-3">
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => setLayerMask(layerId, { gradientMode: 'radial' })}
                  className={buttonClass(mask.gradientMode === 'radial')}
                >
                  {t('gradientRadial')}
                </button>
                <button
                  type="button"
                  onClick={() => setLayerMask(layerId, { gradientMode: 'linear' })}
                  className={buttonClass(mask.gradientMode === 'linear')}
                >
                  {t('gradientLinear')}
                </button>
              </div>
              {mask.gradientMode === 'linear' && (
                <NumberField
                  label={t('maskAngle')}
                  testId="mask-angle"
                  value={mask.gradientAngle}
                  min={0}
                  max={360}
                  step={1}
                  defaultValue={135}
                  format="int"
                  onChange={(gradientAngle) => setLayerMask(layerId, { gradientAngle })}
                />
              )}
            </div>
          )}

          <div className="flex gap-1.5">
            {(['inside', 'outside'] as const).map((mode: LayerMaskMode) => (
              <button
                key={mode}
                type="button"
                data-testid={`layer-mask-mode-${mode}`}
                onClick={() => setLayerMask(layerId, { mode })}
                className={buttonClass(mask.mode === mode)}
              >
                {mode === 'inside' ? t('maskInside') : t('maskOutside')}
              </button>
            ))}
          </div>

          {mask.kind !== 'gradient' && (
            <div className="grid grid-cols-2 gap-2">
              <PercentInput
                label="X %"
                value={mask.rect.x}
                onChange={(x) => setLayerMask(layerId, { rect: { ...mask.rect, x } })}
              />
              <PercentInput
                label="Y %"
                value={mask.rect.y}
                onChange={(y) => setLayerMask(layerId, { rect: { ...mask.rect, y } })}
              />
              <PercentInput
                label={`${t('width')} %`}
                value={mask.rect.w}
                onChange={(w) => setLayerMask(layerId, { rect: { ...mask.rect, w } })}
              />
              <PercentInput
                label={`${t('height')} %`}
                value={mask.rect.h}
                onChange={(h) => setLayerMask(layerId, { rect: { ...mask.rect, h } })}
              />
            </div>
          )}

          <NumberField
            label={t('maskFrom')}
            testId="mask-from"
            value={mask.from}
            min={0}
            max={1}
            step={0.01}
            defaultValue={mask.mode === 'outside' ? 0 : 1}
            format="percent"
            onChange={(from) => setLayerMask(layerId, { from })}
          />
          {mask.mode === 'outside' ? (
            <div className="flex items-center justify-between gap-2 text-[11px] text-[#b7c0b7]">
              <span>{t('maskVia')}</span>
              <span className="font-mono text-[10px] text-[#8d978f]">100%</span>
            </div>
          ) : (
            <NumberField
              label={t('maskVia')}
              testId="mask-via"
              value={mask.via}
              min={0}
              max={1}
              step={0.01}
              defaultValue={1}
              format="percent"
              onChange={(via) => setLayerMask(layerId, { via })}
            />
          )}
          <NumberField
            label={t('maskTo')}
            testId="mask-to"
            value={mask.to}
            min={0}
            max={1}
            step={0.01}
            defaultValue={mask.mode === 'outside' ? 1 : 0}
            format="percent"
            onChange={(to) => setLayerMask(layerId, { to })}
          />
          <NumberField
            label={t('maskSpread')}
            testId="mask-spread"
            value={mask.spread}
            min={0}
            max={1}
            step={0.01}
            defaultValue={0.5}
            format="percent"
            onChange={(spread) => setLayerMask(layerId, { spread })}
          />
          <p className="text-[9px] leading-relaxed text-[#7f8a81]">
            {t('layerMaskHint')}
          </p>
        </>
      )}

      <input
        ref={fileRef}
        data-testid="layer-mask-input"
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0]
          if (file) {
            void loadLayerMask(layerId, file)
              .then(() => setError(null))
              .catch(() => setError(t('shapeImageError')))
          }
          event.target.value = ''
        }}
      />
    </Section>
  )
}
