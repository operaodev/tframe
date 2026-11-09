/** Inspector derecho de la capa seleccionada: contenido, CSS, división y máscara. */
import { useRef } from 'react'
import type { ReactNode } from 'react'
import {
  Circle,
  Heart,
  ImagePlus,
  Layers,
  Palette,
  RotateCcw,
  Star,
  Trash2,
  Triangle,
  Upload,
} from 'lucide-react'
import { useEditorStore } from '@/state/editorStore'
import { useI18n } from '@/i18n/useI18n'
import { NumberField, Section } from '@/components/ui/inspector-fields'
import { BackgroundEditor } from '@/components/editor/BackgroundEditor'
import { DEFAULT_BACKGROUND } from '@/lib/background'
import { DEFAULT_LAYER_MASK, findElement } from '@/lib/elements'
import { MIN_FRACTION } from '@/lib/layout/layout'
import type {
  BackgroundRepeat,
  BackgroundSize,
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
  ShapeKind,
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
  const updateElementStyle = useEditorStore((state) => state.updateElementStyle)
  const distributeChildren = useEditorStore((state) => state.distributeChildren)
  const updateElementText = useEditorStore((state) => state.updateElementText)
  const loadImage = useEditorStore((state) => state.loadImage)
  const setBackground = useEditorStore((state) => state.setBackground)
  const setElementBackgroundOpacity = useEditorStore(
    (state) => state.setElementBackgroundOpacity,
  )
  const clearElementSource = useEditorStore((state) => state.clearElementSource)
  const setLayerPaneCount = useEditorStore((state) => state.setLayerPaneCount)
  const setLayerOrientation = useEditorStore((state) => state.setLayerOrientation)
  const setLayerDiagonalDirection = useEditorStore(
    (state) => state.setLayerDiagonalDirection,
  )
  const setLayerCut = useEditorStore((state) => state.setLayerCut)
  const resetLayerLayout = useEditorStore((state) => state.resetLayerLayout)
  const setLayerMask = useEditorStore((state) => state.setLayerMask)
  const resetLayerMaskRect = useEditorStore((state) => state.resetLayerMaskRect)
  const loadLayerMask = useEditorStore((state) => state.loadLayerMask)
  const fileRef = useRef<HTMLInputElement>(null)
  const maskFileRef = useRef<HTMLInputElement>(null)
  const updateStyle = (patch: Partial<ElementStyle>) =>
    updateElementStyle(element.id, patch)

  if (element.kind === 'frame') {
    return (
      <div
        data-testid="inspector-no-layer"
        className="rounded border border-dashed border-[#2b322d] p-4 text-center text-xs text-[#8d978f]"
      >
        {t('selectLayerHint')}
      </div>
    )
  }

  const mask = element.mask ?? DEFAULT_LAYER_MASK

  return (
    <section data-testid="element-inspector" className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-[10px] font-medium uppercase tracking-[0.22em] text-[#8d978f]">
          {t('layers')}
        </h2>
        <span className="font-mono text-[9px] uppercase tracking-[0.12em] text-[#69736b]">
          {element.text ? 'TEXT' : 'DIV'}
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
          <>
            <div className="flex items-center justify-between gap-2 text-[10px] text-[#7f8a81]">
              <span className="truncate">{element.source.name ?? t('background')}</span>
              <span className="font-mono">
                {element.source.width} × {element.source.height}
              </span>
            </div>
            <SelectInput<BackgroundSize>
              label={t('backgroundSize')}
              value={element.style.backgroundSize}
              options={[
                { value: 'cover', label: 'cover' },
                { value: 'contain', label: 'contain' },
                { value: 'auto', label: 'auto' },
              ]}
              onChange={(backgroundSize) => updateStyle({ backgroundSize })}
            />
            <SelectInput<BackgroundRepeat>
              label={t('backgroundRepeat')}
              value={element.style.backgroundRepeat}
              options={[
                { value: 'no-repeat', label: 'no-repeat' },
                { value: 'repeat', label: 'repeat' },
                { value: 'repeat-x', label: 'repeat-x' },
                { value: 'repeat-y', label: 'repeat-y' },
              ]}
              onChange={(backgroundRepeat) => updateStyle({ backgroundRepeat })}
            />
            <SelectInput<string>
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

      <Section title={t('division')}>
        <div className="mb-1.5 flex items-center justify-between">
          <span className="text-[10px] text-[#7f8a81]">{t('panes')}</span>
          <span className="font-mono text-[10px] text-[#8d978f]">
            {element.layout.count}
          </span>
        </div>
        <div className="grid grid-cols-5 gap-1.5">
          {[0, 1, 2, 3, 4].map((count) => (
            <button
              key={count}
              type="button"
              data-testid={`layer-pane-count-${count}`}
              onClick={() => setLayerPaneCount(element.id, count)}
              className={`rounded border py-1.5 font-mono text-[11px] transition ${
                element.layout.count === count
                  ? 'border-[#c8ff4d]/70 bg-[#c8ff4d]/15 text-[#eef7db]'
                  : 'border-[#2b322d] bg-[#151917] text-[#9aa59c] hover:border-[#c8ff4d]/40'
              }`}
            >
              {count === 0 ? 'X' : count}
            </button>
          ))}
        </div>

        {element.layout.count > 1 && (
          <>
            <div className="mt-2 text-[10px] text-[#7f8a81]">{t('orientation')}</div>
            <div className="grid grid-cols-3 gap-1.5">
              {(['vertical', 'horizontal', 'diagonal'] as const).map((orientation) => (
                <button
                  key={orientation}
                  type="button"
                  data-testid={`layer-orientation-${orientation}`}
                  onClick={() => setLayerOrientation(element.id, orientation)}
                  className={`rounded border py-1.5 text-[9px] uppercase transition ${
                    element.layout.orientation === orientation
                      ? 'border-[#c8ff4d]/70 bg-[#c8ff4d]/15 text-[#eef7db]'
                      : 'border-[#2b322d] bg-[#151917] text-[#9aa59c] hover:border-[#c8ff4d]/40'
                  }`}
                >
                  {t(orientation)}
                </button>
              ))}
            </div>

            {element.layout.orientation === 'diagonal' && (
              <div className="grid grid-cols-2 gap-1.5">
                {(['down', 'up'] as const).map((direction) => (
                  <button
                    key={direction}
                    type="button"
                    data-testid={`layer-diagonal-${direction}`}
                    onClick={() => setLayerDiagonalDirection(element.id, direction)}
                    className={`rounded border py-1.5 text-[9px] uppercase transition ${
                      element.layout.diagonalDirection === direction
                        ? 'border-[#c8ff4d]/70 bg-[#c8ff4d]/15 text-[#eef7db]'
                        : 'border-[#2b322d] bg-[#151917] text-[#9aa59c] hover:border-[#c8ff4d]/40'
                    }`}
                  >
                    {t(direction === 'down' ? 'diagonalDown' : 'diagonalUp')}
                  </button>
                ))}
              </div>
            )}

            <div className="mt-2 flex flex-col gap-2">
              {element.layout.cuts.map((cut, index) => (
                <label key={index} className="block">
                  <div className="mb-1 flex items-center justify-between">
                    <span className="text-[10px] text-[#7f8a81]">
                      {t('cut')} {index + 1}
                    </span>
                    <span className="font-mono text-[10px] text-[#8d978f]">
                      {Math.round(cut * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={MIN_FRACTION * 100}
                    max={(1 - MIN_FRACTION) * 100}
                    step={1}
                    value={cut * 100}
                    onChange={(event) =>
                      setLayerCut(element.id, index, Number(event.target.value) / 100)
                    }
                    className="term-range w-full"
                  />
                </label>
              ))}
            </div>
            <button
              type="button"
              onClick={() => resetLayerLayout(element.id)}
              className="term-secondary-button"
            >
              <RotateCcw size={12} />
              {t('resetDistribution')}
            </button>
          </>
        )}
      </Section>

      <Section title={t('mask')}>
        <label className="flex items-center justify-between gap-2 text-[11px] text-[#b7c0b7]">
          <span>{t('maskEnabled')}</span>
          <input
            type="checkbox"
            data-testid="layer-mask-enabled"
            checked={mask.enabled}
            onChange={(event) =>
              setLayerMask(element.id, { enabled: event.target.checked })
            }
            className="term-checkbox"
          />
        </label>

        {mask.enabled && (
          <>
            <p className="text-[9px] leading-relaxed text-[#7f8a81]">
              {t('layerMaskHint')}
            </p>
            <div className="grid grid-cols-5 gap-1.5">
              {[
                { kind: 'circle' as ShapeKind, Icon: Circle, label: t('shapeCircle') },
                { kind: 'star' as ShapeKind, Icon: Star, label: t('shapeStar') },
                {
                  kind: 'triangle' as ShapeKind,
                  Icon: Triangle,
                  label: t('shapeTriangle'),
                },
                { kind: 'heart' as ShapeKind, Icon: Heart, label: t('shapeHeart') },
              ].map(({ kind, Icon, label }) => (
                <button
                  key={kind}
                  type="button"
                  data-testid={`layer-mask-shape-${kind}`}
                  onClick={() => setLayerMask(element.id, { shape: kind })}
                  title={label}
                  aria-label={label}
                  className={`inline-flex items-center justify-center rounded border py-2 transition ${
                    mask.shape === kind
                      ? 'border-[#c8ff4d]/70 bg-[#c8ff4d]/15 text-[#eef7db]'
                      : 'border-[#2b322d] bg-[#151917] text-[#9aa59c] hover:border-[#c8ff4d]/40'
                  }`}
                >
                  <Icon size={14} />
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  if (mask.customMask) {
                    setLayerMask(element.id, { shape: 'custom' })
                  } else {
                    maskFileRef.current?.click()
                  }
                }}
                title={t('maskCustom')}
                aria-label={t('maskCustom')}
                className={`inline-flex items-center justify-center rounded border py-2 transition ${
                  mask.shape === 'custom'
                    ? 'border-[#c8ff4d]/70 bg-[#c8ff4d]/15 text-[#eef7db]'
                    : 'border-[#2b322d] bg-[#151917] text-[#9aa59c] hover:border-[#c8ff4d]/40'
                }`}
              >
                <Upload size={14} />
              </button>
            </div>

            <SelectInput<'inside' | 'outside'>
              label={t('maskMode')}
              value={mask.mode}
              options={[
                { value: 'inside', label: t('maskInside') },
                { value: 'outside', label: t('maskOutside') },
              ]}
              onChange={(mode) => setLayerMask(element.id, { mode })}
            />

            <NumberField
              label={t('maskFade')}
              testId="mask-fade"
              value={mask.fade}
              min={0}
              max={1}
              step={0.01}
              defaultValue={0.5}
              format="percent"
              onChange={(fade) => setLayerMask(element.id, { fade })}
            />

            <div className="text-[10px] text-[#7f8a81]">{t('maskRect')}</div>
            <Row>
              <NumberInput
                label="X %"
                value={Math.round(mask.rect.x * 100)}
                onChange={(value) =>
                  setLayerMask(element.id, {
                    rect: { ...mask.rect, x: (value ?? 0) / 100 },
                  })
                }
              />
              <NumberInput
                label="Y %"
                value={Math.round(mask.rect.y * 100)}
                onChange={(value) =>
                  setLayerMask(element.id, {
                    rect: { ...mask.rect, y: (value ?? 0) / 100 },
                  })
                }
              />
            </Row>
            <Row>
              <NumberInput
                label={`${t('width')} %`}
                value={Math.round(mask.rect.w * 100)}
                onChange={(value) =>
                  setLayerMask(element.id, {
                    rect: { ...mask.rect, w: (value ?? 5) / 100 },
                  })
                }
              />
              <NumberInput
                label={`${t('height')} %`}
                value={Math.round(mask.rect.h * 100)}
                onChange={(value) =>
                  setLayerMask(element.id, {
                    rect: { ...mask.rect, h: (value ?? 5) / 100 },
                  })
                }
              />
            </Row>

            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => resetLayerMaskRect(element.id)}
                className="term-secondary-button w-auto px-2.5"
              >
                <RotateCcw size={12} />
                {t('maskReset')}
              </button>
              <button
                type="button"
                onClick={() => maskFileRef.current?.click()}
                className="term-secondary-button w-auto px-2.5"
              >
                <Upload size={12} />
                {t('maskUpload')}
              </button>
            </div>

            <input
              ref={maskFileRef}
              data-testid="layer-mask-input"
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(event) => {
                const file = event.target.files?.[0]
                if (file) void loadLayerMask(element.id, file)
                event.target.value = ''
              }}
            />
          </>
        )}
      </Section>

      <Section title={t('panel')}>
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
