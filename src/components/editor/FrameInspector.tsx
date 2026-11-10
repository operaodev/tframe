/** Inspector del frame: fondo de imagen, color o degradado con opciones CSS. */
import { useRef } from 'react'
import { ImagePlus, Layers, Palette, Trash2 } from 'lucide-react'
import { useEditorStore } from '@/state/editorStore'
import { useI18n } from '@/i18n/useI18n'
import { Section } from '@/components/ui/inspector-fields'
import { BackgroundEditor } from '@/components/editor/BackgroundEditor'
import { DEFAULT_BACKGROUND } from '@/lib/background'
import type { BackgroundRepeat, BackgroundSize } from '@/lib/types'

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

export function FrameInspector() {
  const { t } = useI18n()
  const frameBackground = useEditorStore((state) => state.frameBackground)
  const loadFrameImage = useEditorStore((state) => state.loadFrameImage)
  const setFrameBackgroundConfig = useEditorStore(
    (state) => state.setFrameBackgroundConfig,
  )
  const updateFrameBackground = useEditorStore((state) => state.updateFrameBackground)
  const clearFrameBackground = useEditorStore((state) => state.clearFrameBackground)
  const fileRef = useRef<HTMLInputElement>(null)

  return (
    <section data-testid="frame-inspector" className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-[10px] font-medium uppercase tracking-[0.22em] text-[#8d978f]">
          {t('frame')}
        </h2>
        <span className="font-mono text-[9px] uppercase tracking-[0.12em] text-[#69736b]">
          FRAME
        </span>
      </div>

      <Section title={t('frameBackground')}>
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            data-testid="frame-background-image"
            onClick={() => fileRef.current?.click()}
            className="term-secondary-button w-auto px-2.5"
          >
            <ImagePlus size={12} />
            {t('browse')}
          </button>
          {frameBackground.source?.kind !== 'background' && (
            <>
              <button
                type="button"
                data-testid="frame-background-color"
                onClick={() =>
                  void setFrameBackgroundConfig({
                    ...DEFAULT_BACKGROUND,
                    kind: 'color',
                  })
                }
                className="term-secondary-button w-auto px-2.5"
              >
                <Palette size={12} />
                {t('solidColor')}
              </button>
              <button
                type="button"
                data-testid="frame-background-gradient"
                onClick={() =>
                  void setFrameBackgroundConfig({
                    ...DEFAULT_BACKGROUND,
                    kind: 'gradient',
                  })
                }
                className="term-secondary-button w-auto px-2.5"
              >
                <Layers size={12} />
                {t('gradient')}
              </button>
            </>
          )}
          {frameBackground.source && (
            <button
              type="button"
              data-testid="frame-background-clear"
              onClick={clearFrameBackground}
              className="term-secondary-button w-auto px-2.5 text-[#e18b8b]"
            >
              <Trash2 size={12} />
              {t('clearFrameBackground')}
            </button>
          )}
        </div>

        {frameBackground.source && (
          <>
            <div className="flex items-center justify-between gap-2 text-[10px] text-[#7f8a81]">
              <span className="truncate">
                {frameBackground.source.name ?? t('frameBackground')}
              </span>
              <span className="font-mono">
                {frameBackground.source.width} × {frameBackground.source.height}
              </span>
            </div>
            <SelectInput
              label={t('backgroundSize')}
              testId="frame-background-size"
              value={frameBackground.size}
              options={[
                { value: 'cover', label: 'cover' },
                { value: 'contain', label: 'contain' },
                { value: 'auto', label: 'auto' },
              ]}
              onChange={(value) =>
                updateFrameBackground({ size: value as BackgroundSize })
              }
            />
            <SelectInput
              label={t('backgroundRepeat')}
              testId="frame-background-repeat"
              value={frameBackground.repeat}
              options={[
                { value: 'no-repeat', label: 'no-repeat' },
                { value: 'repeat', label: 'repeat' },
                { value: 'repeat-x', label: 'repeat-x' },
                { value: 'repeat-y', label: 'repeat-y' },
              ]}
              onChange={(value) =>
                updateFrameBackground({ repeat: value as BackgroundRepeat })
              }
            />
            <SelectInput
              label={t('backgroundPosition')}
              testId="frame-background-position"
              value={frameBackground.position}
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
              onChange={(position) => updateFrameBackground({ position })}
            />
            <label className="block">
              <div className="mb-1 flex items-center justify-between">
                <span className="text-[10px] text-[#7f8a81]">
                  {t('backgroundOpacity')}
                </span>
                <span className="font-mono text-[10px] text-[#8d978f]">
                  {Math.round(frameBackground.opacity * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={frameBackground.opacity}
                onChange={(event) =>
                  updateFrameBackground({ opacity: Number(event.target.value) })
                }
                className="term-range w-full"
              />
            </label>
            {frameBackground.source.kind === 'background' && (
              <BackgroundEditor target="frame" inline />
            )}
          </>
        )}

        <input
          ref={fileRef}
          data-testid="frame-background-input"
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(event) => {
            const file = event.target.files?.[0]
            if (file) void loadFrameImage(file)
            event.target.value = ''
          }}
        />
      </Section>
    </section>
  )
}
