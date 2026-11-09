/** Inspector izquierdo del frame: fondo, opacidad y layout base. */
import { useRef } from 'react'
import { ImagePlus, Layers, Palette, Trash2 } from 'lucide-react'
import { useEditorStore } from '@/state/editorStore'
import { useI18n } from '@/i18n/useI18n'
import { Section } from '@/components/ui/inspector-fields'
import { BackgroundEditor } from '@/components/editor/BackgroundEditor'
import { DEFAULT_BACKGROUND } from '@/lib/background'
import { findElement } from '@/lib/elements'
import type {
  BackgroundRepeat,
  BackgroundSize,
  ElementAlign,
  ElementDisplay,
  ElementFlexDirection,
  ElementFlexWrap,
  ElementJustify,
  ElementOverflow,
} from '@/lib/types'

function Select({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: string
  options: Array<{ value: string; label: string }>
  onChange: (value: string) => void
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-[10px] text-[#7f8a81]">{label}</span>
      <select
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
  const frame = useEditorStore((state) => state.frame)
  const updateElementStyle = useEditorStore((state) => state.updateElementStyle)
  const distributeChildren = useEditorStore((state) => state.distributeChildren)
  const setElementOpacity = useEditorStore((state) => state.setElementOpacity)
  const setElementVisible = useEditorStore((state) => state.setElementVisible)
  const setElementBackgroundOpacity = useEditorStore(
    (state) => state.setElementBackgroundOpacity,
  )
  const clearElementSource = useEditorStore((state) => state.clearElementSource)
  const loadImage = useEditorStore((state) => state.loadImage)
  const setBackground = useEditorStore((state) => state.setBackground)
  const fileRef = useRef<HTMLInputElement>(null)
  const element = findElement(frame, frame.id) ?? frame
  const updateStyle = (patch: Parameters<typeof updateElementStyle>[1]) =>
    updateElementStyle(element.id, patch)

  return (
    <section data-testid="frame-inspector" className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-[10px] font-medium uppercase tracking-[0.22em] text-[#8d978f]">
          {t('frameLabel')}
        </h2>
        <span className="font-mono text-[9px] uppercase tracking-[0.12em] text-[#69736b]">
          FRAME
        </span>
      </div>

      <Section title={t('background')}>
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="term-secondary-button w-auto px-2.5"
          >
            <ImagePlus size={12} />
            {t('changeImage')}
          </button>
          <button
            type="button"
            onClick={() =>
              void setBackground({ ...DEFAULT_BACKGROUND, kind: 'color' }, element.id)
            }
            className="term-secondary-button w-auto px-2.5"
          >
            <Palette size={12} />
            {t('solidColor')}
          </button>
          <button
            type="button"
            onClick={() =>
              void setBackground({ ...DEFAULT_BACKGROUND, kind: 'gradient' }, element.id)
            }
            className="term-secondary-button w-auto px-2.5"
          >
            <Layers size={12} />
            {t('gradient')}
          </button>
          {element.source && (
            <button
              type="button"
              onClick={() => clearElementSource(element.id)}
              className="term-secondary-button w-auto px-2.5 text-[#e18b8b]"
            >
              <Trash2 size={12} />
              {t('clearLayerSource')}
            </button>
          )}
        </div>

        {element.source && (
          <>
            <Select
              label={t('backgroundSize')}
              value={element.style.backgroundSize}
              options={[
                { value: 'cover', label: 'cover' },
                { value: 'contain', label: 'contain' },
                { value: 'auto', label: 'auto' },
              ]}
              onChange={(value) =>
                updateStyle({ backgroundSize: value as BackgroundSize })
              }
            />
            <Select
              label={t('backgroundRepeat')}
              value={element.style.backgroundRepeat}
              options={[
                { value: 'no-repeat', label: 'no-repeat' },
                { value: 'repeat', label: 'repeat' },
                { value: 'repeat-x', label: 'repeat-x' },
                { value: 'repeat-y', label: 'repeat-y' },
              ]}
              onChange={(value) =>
                updateStyle({ backgroundRepeat: value as BackgroundRepeat })
              }
            />
            <Select
              label={t('backgroundPosition')}
              value={element.style.backgroundPosition}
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
              onChange={(backgroundPosition) => updateStyle({ backgroundPosition })}
            />
            <label className="block">
              <div className="mb-1 flex items-center justify-between">
                <span className="text-[10px] text-[#7f8a81]">
                  {t('backgroundOpacity')}
                </span>
                <span className="font-mono text-[10px] text-[#8d978f]">
                  {Math.round(element.backgroundOpacity * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={element.backgroundOpacity}
                onChange={(event) =>
                  setElementBackgroundOpacity(element.id, Number(event.target.value))
                }
                className="term-range w-full"
              />
            </label>
            {element.source.kind === 'background' && (
              <BackgroundEditor elementId={element.id} inline key={element.id} />
            )}
          </>
        )}

        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(event) => {
            const file = event.target.files?.[0]
            if (file) void loadImage(file, element.id)
            event.target.value = ''
          }}
        />
      </Section>

      <Section title={t('cssLayout')}>
        <Select
          label={t('display')}
          value={element.style.display}
          options={[
            { value: 'block', label: t('displayBlock') },
            { value: 'flex', label: t('displayFlex') },
            { value: 'grid', label: t('displayGrid') },
          ]}
          onChange={(value) => updateStyle({ display: value as ElementDisplay })}
        />
        {element.style.display === 'flex' && (
          <>
            <Select
              label={t('flexDirection')}
              value={element.style.flexDirection}
              options={[
                { value: 'row', label: t('row') },
                { value: 'column', label: t('column') },
              ]}
              onChange={(value) =>
                updateStyle({ flexDirection: value as ElementFlexDirection })
              }
            />
            <Select
              label={t('flexWrap')}
              value={element.style.flexWrap}
              options={[
                { value: 'nowrap', label: t('nowrap') },
                { value: 'wrap', label: t('wrap') },
              ]}
              onChange={(value) => updateStyle({ flexWrap: value as ElementFlexWrap })}
            />
            <Select
              label={t('justifyContent')}
              value={element.style.justifyContent}
              options={[
                { value: 'flex-start', label: t('alignStart') },
                { value: 'center', label: t('alignCenter') },
                { value: 'flex-end', label: t('alignEnd') },
                { value: 'space-between', label: t('spaceBetween') },
                { value: 'space-around', label: t('spaceAround') },
                { value: 'space-evenly', label: t('spaceEvenly') },
              ]}
              onChange={(value) =>
                updateStyle({ justifyContent: value as ElementJustify })
              }
            />
            <Select
              label={t('alignItems')}
              value={element.style.alignItems}
              options={[
                { value: 'stretch', label: t('stretch') },
                { value: 'flex-start', label: t('alignStart') },
                { value: 'center', label: t('alignCenter') },
                { value: 'flex-end', label: t('alignEnd') },
              ]}
              onChange={(value) => updateStyle({ alignItems: value as ElementAlign })}
            />
          </>
        )}
        {element.style.display === 'grid' && (
          <Select
            label={t('gridColumns')}
            value={String(element.style.gridColumns)}
            options={Array.from({ length: 6 }, (_, index) => ({
              value: String(index + 1),
              label: String(index + 1),
            }))}
            onChange={(value) => {
              updateStyle({ gridColumns: Number(value) })
            }}
          />
        )}
        <label className="flex items-center justify-between gap-2 text-[10px] text-[#7f8a81]">
          <span>{t('gap')}</span>
          <input
            type="number"
            min={0}
            value={element.style.gap}
            onChange={(event) =>
              updateStyle({ gap: Math.max(0, Number(event.target.value)) })
            }
            className="term-input w-[86px] px-1.5 py-1 text-right font-mono text-[10px]"
          />
        </label>
        <label className="flex items-center justify-between gap-2 text-[10px] text-[#7f8a81]">
          <span>{t('padding')}</span>
          <input
            type="number"
            min={0}
            value={element.style.padding}
            onChange={(event) =>
              updateStyle({ padding: Math.max(0, Number(event.target.value)) })
            }
            className="term-input w-[86px] px-1.5 py-1 text-right font-mono text-[10px]"
          />
        </label>
        <Select
          label={t('overflow')}
          value={element.style.overflow}
          options={[
            { value: 'visible', label: t('overflowVisible') },
            { value: 'hidden', label: t('overflowHidden') },
          ]}
          onChange={(value) => updateStyle({ overflow: value as ElementOverflow })}
        />
        {element.style.display !== 'block' && element.children.length > 0 && (
          <button
            type="button"
            onClick={() => distributeChildren(element.id)}
            className="term-secondary-button"
          >
            <Layers size={12} />
            {t('distributeLayers')}
          </button>
        )}
      </Section>

      <Section title={t('panel')}>
        <label className="block">
          <div className="mb-1 flex items-center justify-between">
            <span className="text-[10px] text-[#7f8a81]">{t('opacity')}</span>
            <span className="font-mono text-[10px] text-[#8d978f]">
              {Math.round(element.opacity * 100)}%
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={element.opacity}
            onChange={(event) =>
              setElementOpacity(element.id, Number(event.target.value))
            }
            className="term-range w-full"
          />
        </label>
        <label className="flex items-center justify-between gap-2 text-[11px] text-[#b7c0b7]">
          <span>{t('visible')}</span>
          <input
            type="checkbox"
            checked={element.visible}
            onChange={(event) => setElementVisible(element.id, event.target.checked)}
            className="term-checkbox"
          />
        </label>
      </Section>
    </section>
  )
}
