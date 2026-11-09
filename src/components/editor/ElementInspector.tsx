/** Inspector de contenido, CSS y texto del elemento seleccionado. */
import { useRef } from 'react'
import type { ReactNode } from 'react'
import { ImagePlus, Layers, Palette, Trash2 } from 'lucide-react'
import { useEditorStore } from '@/state/editorStore'
import { useI18n } from '@/i18n/useI18n'
import { Section } from '@/components/ui/inspector-fields'
import { BackgroundEditor } from '@/components/editor/BackgroundEditor'
import { DEFAULT_BACKGROUND } from '@/lib/background'
import { findElement } from '@/lib/elements'
import type {
  ElementAlign,
  ElementDisplay,
  ElementFlexDirection,
  ElementFlexWrap,
  ElementFont,
  ElementJustify,
  ElementOverflow,
  ElementPosition,
  ElementStyle,
  ElementTextAlign,
} from '@/lib/types'

function NumberInput({
  label,
  value,
  onChange,
  placeholder,
  min = 0,
}: {
  label: string
  value: number | null
  onChange: (value: number | null) => void
  placeholder?: string
  min?: number
}) {
  return (
    <label className="flex items-center justify-between gap-2">
      <span className="text-[10px] text-[#7f8a81]">{label}</span>
      <input
        type="number"
        value={value ?? ''}
        placeholder={placeholder}
        min={min}
        onChange={(event) => {
          const raw = event.target.value
          onChange(raw === '' ? null : Math.max(min, Number(raw)))
        }}
        className="term-input w-[86px] px-1.5 py-1 text-right font-mono text-[10px]"
      />
    </label>
  )
}

function SelectInput<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: T
  options: Array<{ value: T; label: string }>
  onChange: (value: T) => void
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-[10px] text-[#7f8a81]">{label}</span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value as T)}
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

function Row({ children }: { children: ReactNode }) {
  return <div className="grid grid-cols-2 gap-2">{children}</div>
}

export function ElementInspector() {
  const { t } = useI18n()
  const frame = useEditorStore((state) => state.frame)
  const selectedElementId = useEditorStore((state) => state.selectedElementId)
  const element = findElement(frame, selectedElementId) ?? frame
  const setElementName = useEditorStore((state) => state.setElementName)
  const setElementVisible = useEditorStore((state) => state.setElementVisible)
  const setElementOpacity = useEditorStore((state) => state.setElementOpacity)
  const updateElementStyle = useEditorStore((state) => state.updateElementStyle)
  const distributeChildren = useEditorStore((state) => state.distributeChildren)
  const updateElementText = useEditorStore((state) => state.updateElementText)
  const loadImage = useEditorStore((state) => state.loadImage)
  const setBackground = useEditorStore((state) => state.setBackground)
  const setElementBackgroundOpacity = useEditorStore(
    (state) => state.setElementBackgroundOpacity,
  )
  const clearElementSource = useEditorStore((state) => state.clearElementSource)
  const fileRef = useRef<HTMLInputElement>(null)
  const isFrame = element.kind === 'frame'
  const updateStyle = (patch: Partial<ElementStyle>) =>
    updateElementStyle(element.id, patch)

  return (
    <section data-testid="element-inspector" className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-[10px] font-medium uppercase tracking-[0.22em] text-[#8d978f]">
          {isFrame ? t('frameLabel') : t('layers')}
        </h2>
        <span className="font-mono text-[9px] uppercase tracking-[0.12em] text-[#69736b]">
          {isFrame ? 'FRAME' : element.text ? 'TEXT' : 'DIV'}
        </span>
      </div>

      <label className="block">
        <span className="mb-1 block text-[10px] text-[#7f8a81]">{t('elementName')}</span>
        <input
          value={element.name}
          onChange={(event) => setElementName(element.id, event.target.value)}
          className="term-input w-full text-[11px]"
        />
      </label>

      <Section title={t('elementContent')}>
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
              {t('clearContent')}
            </button>
          )}
        </div>

        {element.source && (
          <div className="flex items-center justify-between gap-2 text-[10px] text-[#7f8a81]">
            <span className="truncate">{element.source.name ?? t('background')}</span>
            <span className="font-mono">
              {element.source.width} × {element.source.height}
            </span>
          </div>
        )}

        {element.source?.kind === 'background' && (
          <>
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
            <BackgroundEditor elementId={element.id} inline key={element.id} />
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

        {!element.source && !element.text && (
          <p className="text-[10px] leading-relaxed text-[#7f8a81]">
            {t('emptyElementHint')}
          </p>
        )}
      </Section>

      {element.text && (
        <Section title={t('contentText')}>
          <textarea
            value={element.text.value}
            onChange={(event) =>
              updateElementText(element.id, { value: event.target.value })
            }
            rows={3}
            className="term-input w-full resize-none text-[11px]"
          />
          <Row>
            <NumberInput
              label={t('fontSize')}
              value={element.text.fontSize}
              min={8}
              onChange={(fontSize) =>
                updateElementText(element.id, { fontSize: fontSize ?? 8 })
              }
            />
            <NumberInput
              label={t('lineHeight')}
              value={element.text.lineHeight}
              min={0.5}
              onChange={(lineHeight) =>
                updateElementText(element.id, { lineHeight: lineHeight ?? 1 })
              }
            />
          </Row>
          <Row>
            <label className="flex items-center justify-between gap-2">
              <span className="text-[10px] text-[#7f8a81]">{t('textColor')}</span>
              <input
                type="color"
                value={element.text.color}
                onChange={(event) =>
                  updateElementText(element.id, { color: event.target.value })
                }
                className="h-6 w-8 rounded border border-[#2b4035] bg-transparent"
              />
            </label>
            <NumberInput
              label={t('fontWeight')}
              value={element.text.fontWeight}
              min={100}
              onChange={(fontWeight) =>
                updateElementText(element.id, { fontWeight: fontWeight ?? 400 })
              }
            />
          </Row>
          <SelectInput<ElementTextAlign>
            label={t('textAlign')}
            value={element.text.align}
            options={[
              { value: 'left', label: t('alignStart') },
              { value: 'center', label: t('alignCenter') },
              { value: 'right', label: t('alignEnd') },
            ]}
            onChange={(align) => updateElementText(element.id, { align })}
          />
          <SelectInput<ElementFont>
            label={t('fontFamily')}
            value={element.text.font}
            options={[
              { value: 'sans', label: 'Sans' },
              { value: 'mono', label: 'Mono' },
              { value: 'display', label: 'Display' },
            ]}
            onChange={(font) => updateElementText(element.id, { font })}
          />
        </Section>
      )}

      <Section title={t('cssLayout')}>
        <SelectInput<ElementDisplay>
          label={t('display')}
          value={element.style.display}
          options={[
            { value: 'block', label: t('displayBlock') },
            { value: 'flex', label: t('displayFlex') },
            { value: 'grid', label: t('displayGrid') },
          ]}
          onChange={(display) => updateStyle({ display })}
        />
        {element.style.display === 'flex' && (
          <>
            <Row>
              <SelectInput<ElementFlexDirection>
                label={t('flexDirection')}
                value={element.style.flexDirection}
                options={[
                  { value: 'row', label: t('row') },
                  { value: 'column', label: t('column') },
                ]}
                onChange={(flexDirection) => updateStyle({ flexDirection })}
              />
              <SelectInput<ElementFlexWrap>
                label={t('flexWrap')}
                value={element.style.flexWrap}
                options={[
                  { value: 'nowrap', label: t('nowrap') },
                  { value: 'wrap', label: t('wrap') },
                ]}
                onChange={(flexWrap) => updateStyle({ flexWrap })}
              />
            </Row>
            <SelectInput<ElementJustify>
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
              onChange={(justifyContent) => updateStyle({ justifyContent })}
            />
            <SelectInput<ElementAlign>
              label={t('alignItems')}
              value={element.style.alignItems}
              options={[
                { value: 'stretch', label: t('stretch') },
                { value: 'flex-start', label: t('alignStart') },
                { value: 'center', label: t('alignCenter') },
                { value: 'flex-end', label: t('alignEnd') },
              ]}
              onChange={(alignItems) => updateStyle({ alignItems })}
            />
          </>
        )}
        {element.style.display === 'grid' && (
          <Row>
            <NumberInput
              label={t('gridColumns')}
              value={element.style.gridColumns}
              min={1}
              onChange={(gridColumns) => updateStyle({ gridColumns: gridColumns ?? 1 })}
            />
            <NumberInput
              label={t('gridRows')}
              value={element.style.gridRows}
              min={1}
              onChange={(gridRows) => updateStyle({ gridRows: gridRows ?? 1 })}
            />
          </Row>
        )}
        <NumberInput
          label={t('gap')}
          value={element.style.gap}
          onChange={(gap) => updateStyle({ gap: gap ?? 0 })}
        />
        <NumberInput
          label={t('padding')}
          value={element.style.padding}
          onChange={(padding) => updateStyle({ padding: padding ?? 0 })}
        />
        <NumberInput
          label={t('borderRadius')}
          value={element.style.borderRadius}
          onChange={(borderRadius) => updateStyle({ borderRadius: borderRadius ?? 0 })}
        />
        <SelectInput<ElementOverflow>
          label={t('overflow')}
          value={element.style.overflow}
          options={[
            { value: 'visible', label: t('overflowVisible') },
            { value: 'hidden', label: t('overflowHidden') },
          ]}
          onChange={(overflow) => updateStyle({ overflow })}
        />
        {element.style.display !== 'block' && (
          <p className="text-[9px] leading-relaxed text-[#7f8a81]">
            {t('absoluteLayoutHint')}
          </p>
        )}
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

      {!isFrame && (
        <Section title={t('position')}>
          <SelectInput<ElementPosition>
            label={t('position')}
            value={element.style.position}
            options={[
              { value: 'static', label: t('positionStatic') },
              { value: 'relative', label: t('positionRelative') },
              { value: 'absolute', label: t('positionAbsolute') },
            ]}
            onChange={(position) => {
              const patch: Partial<ElementStyle> = { position }
              // Al pasar al flujo, conservamos un tamaño visible editable.
              if (position !== 'absolute') {
                if (element.style.width === null) {
                  patch.width = Math.round(Number(frame.style.width) || 1600)
                }
                if (element.style.height === null) {
                  patch.height = Math.round(Number(frame.style.height) || 900)
                }
              }
              updateStyle(patch)
            }}
          />
          <Row>
            <NumberInput
              label={t('insetTop')}
              value={element.style.top}
              placeholder="auto"
              onChange={(top) => updateStyle({ top })}
            />
            <NumberInput
              label={t('insetRight')}
              value={element.style.right}
              placeholder="auto"
              onChange={(right) => updateStyle({ right })}
            />
          </Row>
          <Row>
            <NumberInput
              label={t('insetBottom')}
              value={element.style.bottom}
              placeholder="auto"
              onChange={(bottom) => updateStyle({ bottom })}
            />
            <NumberInput
              label={t('insetLeft')}
              value={element.style.left}
              placeholder="auto"
              onChange={(left) => updateStyle({ left })}
            />
          </Row>
          <Row>
            <NumberInput
              label={t('width')}
              value={element.style.width}
              placeholder="auto"
              onChange={(width) => updateStyle({ width })}
            />
            <NumberInput
              label={t('height')}
              value={element.style.height}
              placeholder="auto"
              onChange={(height) => updateStyle({ height })}
            />
          </Row>
          <Row>
            <NumberInput
              label={t('minWidth')}
              value={element.style.minWidth}
              onChange={(minWidth) => updateStyle({ minWidth: minWidth ?? 0 })}
            />
            <NumberInput
              label={t('minHeight')}
              value={element.style.minHeight}
              onChange={(minHeight) => updateStyle({ minHeight: minHeight ?? 0 })}
            />
          </Row>
          <NumberInput
            label={t('margin')}
            value={element.style.margin}
            onChange={(margin) => updateStyle({ margin: margin ?? 0 })}
          />
          <NumberInput
            label={t('zIndex')}
            value={element.style.zIndex}
            onChange={(zIndex) => updateStyle({ zIndex: zIndex ?? 0 })}
          />
        </Section>
      )}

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
