import { X } from 'lucide-react'
import { useI18n } from '@/i18n/useI18n'
import { useBackgroundEditor } from '@/components/editor/hooks/useBackgroundEditor'

function ColorInput({
  label,
  value,
  onChange,
}: {
  label: string
  value: string
  onChange: (value: string) => void
}) {
  return (
    <label className="flex items-center justify-between gap-2">
      <span className="text-[11px] text-[#b7c0b7]">{label}</span>
      <span className="flex items-center gap-2">
        <span className="font-mono text-[10px] uppercase text-[#8d978f]">{value}</span>
        <span className="relative h-6 w-8 overflow-hidden rounded border border-[#2b4035]">
          <input
            type="color"
            value={value}
            onChange={(event) => onChange(event.target.value)}
            className="absolute -inset-2 h-12 w-14 cursor-pointer border-0 bg-transparent p-0"
          />
        </span>
      </span>
    </label>
  )
}

export function BackgroundEditor({
  layerId,
  target = 'layer',
  onClose,
  inline = false,
}: {
  layerId?: string
  target?: 'layer' | 'frame'
  onClose?: () => void
  inline?: boolean
}) {
  const { t } = useI18n()
  const { draft, preview, apply, addStop, updateStop, removeStop } = useBackgroundEditor(
    target,
    layerId,
  )

  return (
    <div
      data-testid="background-editor"
      className={
        inline
          ? 'relative w-full rounded-xl border border-[#252b27] bg-[#101412] p-3'
          : 'absolute right-4 top-14 z-40 w-[300px] rounded-xl border border-[#2b322d] bg-[#0b0e0c] p-4 shadow-[0_18px_60px_rgba(0,0,0,0.65)]'
      }
    >
      <div className="mb-3 flex items-center justify-between gap-2">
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

      <div
        className="mb-3 h-16 rounded-lg border border-[#2b322d]"
        style={{ background: preview }}
        aria-hidden="true"
      />

      <div className="mb-3 grid grid-cols-2 gap-1.5">
        <button
          type="button"
          data-testid="background-kind-color"
          onClick={() => apply({ kind: 'color' })}
          className={`rounded border py-1.5 text-[10px] transition ${
            draft.kind === 'color'
              ? 'border-[#c8ff4d]/70 bg-[#c8ff4d]/15 text-[#eef7db]'
              : 'border-[#2b322d] bg-[#151917] text-[#9aa59c] hover:border-[#c8ff4d]/40'
          }`}
        >
          {t('solidColor')}
        </button>
        <button
          type="button"
          data-testid="background-kind-gradient"
          onClick={() => apply({ kind: 'gradient' })}
          className={`rounded border py-1.5 text-[10px] transition ${
            draft.kind === 'gradient'
              ? 'border-[#c8ff4d]/70 bg-[#c8ff4d]/15 text-[#eef7db]'
              : 'border-[#2b322d] bg-[#151917] text-[#9aa59c] hover:border-[#c8ff4d]/40'
          }`}
        >
          {t('gradient')}
        </button>
      </div>

      {draft.kind === 'color' ? (
        <ColorInput
          label={t('backgroundColor')}
          value={draft.color}
          onChange={(color) => apply({ color })}
        />
      ) : (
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
              className="rounded border border-[#2b322d] bg-[#151917] px-2 py-1 text-[10px] text-[#b7c0b7] transition hover:border-[#c8ff4d]/50 hover:text-[#eef7db] disabled:opacity-35"
            >
              + {t('addStop')}
            </button>
          </div>

          <div className="flex max-h-[180px] flex-col gap-2 overflow-y-auto pr-0.5">
            {draft.stops.map((stop, index) => (
              <div
                key={index}
                className="rounded border border-[#252b27] bg-[#101412] p-2"
              >
                <ColorInput
                  label={`${t('gradientStops')} ${index + 1}`}
                  value={stop.color}
                  onChange={(color) => updateStop(index, { color })}
                />
                <div className="mt-2 flex items-center gap-2">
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
                  <button
                    type="button"
                    onClick={() => removeStop(index)}
                    disabled={draft.stops.length <= 2}
                    aria-label={t('removeStop')}
                    className="flex h-5 w-5 items-center justify-center rounded border border-[#2b322d] bg-[#151917] text-[#9aa59c] transition hover:border-[#e18b8b]/50 hover:text-[#ffc0c0] disabled:opacity-30"
                  >
                    <X size={11} />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {draft.mode === 'linear' && (
            <label className="block">
              <div className="mb-1 flex items-center justify-between">
                <span className="text-[11px] text-[#b7c0b7]">{t('gradientAngle')}</span>
                <span className="font-mono text-[10px] text-[#8d978f]">
                  {Math.round(draft.angle)}°
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={360}
                step={1}
                value={draft.angle}
                onChange={(event) => apply({ angle: Number(event.target.value) })}
                className="term-range w-full"
              />
            </label>
          )}
        </div>
      )}
    </div>
  )
}
