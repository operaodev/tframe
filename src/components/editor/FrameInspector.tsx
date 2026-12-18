/** Inspector del frame: fondo de imagen, color o degradado con opciones CSS. */
import { ImagePlus, Layers, Palette, Trash2 } from 'lucide-react'
import { useI18n } from '@/i18n/useI18n'
import { Section } from '@/components/ui/inspector-fields'
import { BackgroundEditor } from '@/components/editor/BackgroundEditor'
import { DEFAULT_BACKGROUND } from '@/lib/background'
import { useFrameInspector } from '@/components/editor/hooks/useFrameInspector'

export function FrameInspector() {
  const { t } = useI18n()
  const {
    frameBackground,
    fileRef,
    setFrameBackgroundConfig,
    clearFrameBackground,
    onFileChange,
  } = useFrameInspector()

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
          <div className="flex items-center justify-between gap-2 text-[10px] text-[#7f8a81]">
            <span className="truncate">
              {frameBackground.source.name ?? t('frameBackground')}
            </span>
            <span className="font-mono">
              {frameBackground.source.width} × {frameBackground.source.height}
            </span>
          </div>
        )}

        <BackgroundEditor target="frame" inline testId="frame-background-editor" />

        <input
          ref={fileRef}
          data-testid="frame-background-input"
          type="file"
          accept="image/*"
          className="hidden"
          onChange={onFileChange}
        />
      </Section>
    </section>
  )
}
