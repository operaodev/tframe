/** Controles de distribución, cortes, formas y composición. */
import { useRef, useState } from 'react'
import {
  ArrowDownRight,
  ArrowUpRight,
  Circle,
  Columns2,
  Heart,
  LogIn,
  LogOut,
  RotateCcw,
  Rows2,
  Slash,
  Split,
  Star,
  Triangle,
  Upload,
} from 'lucide-react'
import { useEditorStore } from '@/state/editorStore'
import { useI18n } from '@/i18n/useI18n'
import { MAX_PANES, MIN_FRACTION, equalCuts } from '@/lib/layout/layout'
import { loadShapeMaskFromFile } from '@/lib/layout/maskShape'

export function LayoutPanel() {
  const { t } = useI18n()
  const layer = useEditorStore((state) =>
    state.layers.find((item) => item.id === state.selectedLayerId),
  )
  const setPaneCount = useEditorStore((state) => state.setPaneCount)
  const setOrientation = useEditorStore((state) => state.setOrientation)
  const setDiagonalDirection = useEditorStore((state) => state.setDiagonalDirection)
  const updateCut = useEditorStore((state) => state.updateCut)
  const resetDistribution = useEditorStore((state) => state.resetDistribution)
  const setShapeKind = useEditorStore((state) => state.setShapeKind)
  const setCustomMask = useEditorStore((state) => state.setCustomMask)
  const setShapeMode = useEditorStore((state) => state.setShapeMode)
  const setShapeFade = useEditorStore((state) => state.setShapeFade)
  const resetShapeFade = useEditorStore((state) => state.resetShapeFade)
  const resetShapeRect = useEditorStore((state) => state.resetShapeRect)
  const customMaskInputRef = useRef<HTMLInputElement>(null)
  const [maskError, setMaskError] = useState<string | null>(null)

  if (!layer) return null
  const layout = layer.layout

  const counts = Array.from({ length: MAX_PANES + 1 }, (_, index) => index)
  const isDiagonal = layout.orientation === 'diagonal'
  const isShape = layout.orientation === 'shape'
  const shapeMode = layout.shapeMode ?? 'independent'
  const isOrigin = isShape && shapeMode !== 'independent'
  const shapeFade = layout.shapeFade ?? 0.5
  const shapeModeLabel =
    shapeMode === 'outside-in'
      ? t('shapeOutsideIn')
      : shapeMode === 'inside-out'
        ? t('shapeInsideOut')
        : t('shapeIndependent')
  const hasCuts = layout.count > 1
  const customMask = layout.customMask
  const shapeOptions = [
    { kind: 'circle' as const, label: t('shapeCircle'), Icon: Circle },
    { kind: 'star' as const, label: t('shapeStar'), Icon: Star },
    {
      kind: 'triangle' as const,
      label: t('shapeTriangle'),
      Icon: Triangle,
    },
    { kind: 'heart' as const, label: t('shapeHeart'), Icon: Heart },
  ]

  const openMaskPicker = () => customMaskInputRef.current?.click()

  const importMask = async (file: File | undefined) => {
    if (!file) return
    try {
      const mask = await loadShapeMaskFromFile(file)
      setCustomMask(mask)
      setMaskError(null)
    } catch {
      setMaskError(t('shapeImageError'))
    }
  }

  const shapeButtonClass = (active: boolean) =>
    `inline-flex items-center justify-center rounded border py-2 transition ${
      active
        ? 'border-[#c8ff4d]/70 bg-[#c8ff4d]/15 text-[#eef7db]'
        : 'border-[#2b322d] bg-[#151917] text-[#9aa59c] hover:border-[#c8ff4d]/40 hover:text-[#eef7db]'
    }`

  return (
    <div data-testid="layout-panel" className="flex flex-col gap-5">
      <section>
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-[10px] font-medium uppercase tracking-[0.22em] text-[#8d978f]">
            {t('layout')}
          </h2>
          {isShape && (
            <button
              type="button"
              data-testid="layout-shape-reset"
              onClick={resetShapeRect}
              className="inline-flex h-6 w-6 items-center justify-center rounded border border-[#2b322d] bg-[#151917] text-[#9aa59c] transition hover:border-[#c8ff4d]/50 hover:text-[#eef7db]"
              title={t('resetShapeRect')}
              aria-label={t('resetShapeRect')}
            >
              <RotateCcw size={12} />
            </button>
          )}
        </div>

        <div className="mb-3">
          <div className="mb-1.5 flex items-center justify-between">
            <span className="text-[11px] text-[#b7c0b7]">{t('panes')}</span>
            <span className="font-mono text-[10px] text-[#8d978f]">{layout.count}</span>
          </div>
          <div data-testid="layout-panes-group">
            <div className="grid grid-cols-5 gap-1.5">
              {counts.map((count) => (
                <button
                  key={count}
                  type="button"
                  data-testid={`layout-count-${count}`}
                  onClick={() => setPaneCount(count)}
                  aria-label={count === 0 ? t('noPanes') : `${count}`}
                  aria-pressed={!isShape && layout.count === count}
                  className={`rounded border py-1.5 font-mono text-[12px] transition ${
                    !isShape && layout.count === count
                      ? 'border-[#c8ff4d]/70 bg-[#c8ff4d]/15 text-[#eef7db]'
                      : 'border-[#2b322d] bg-[#151917] text-[#9aa59c] hover:border-[#c8ff4d]/40 hover:text-[#eef7db]'
                  }`}
                >
                  {count === 0 ? 'X' : count}
                </button>
              ))}
            </div>

            <div className="mt-1.5 grid grid-cols-5 gap-1.5">
              {shapeOptions.map(({ kind, label, Icon }) => (
                <button
                  key={kind}
                  type="button"
                  data-testid={`layout-shape-${kind}`}
                  onClick={() => setShapeKind(kind)}
                  title={label}
                  aria-label={label}
                  aria-pressed={isShape && layout.shape === kind}
                  className={shapeButtonClass(isShape && layout.shape === kind)}
                >
                  <Icon size={15} />
                </button>
              ))}

              {customMask ? (
                <button
                  type="button"
                  data-testid="layout-shape-custom"
                  onClick={() => setShapeKind('custom')}
                  title={t('customShape')}
                  aria-label={t('customShape')}
                  aria-pressed={isShape && layout.shape === 'custom'}
                  className={shapeButtonClass(isShape && layout.shape === 'custom')}
                >
                  <img
                    src={customMask.dataUrl}
                    alt=""
                    draggable={false}
                    className="h-4 w-4 object-contain"
                  />
                </button>
              ) : (
                <button
                  type="button"
                  data-testid="layout-shape-add"
                  onClick={openMaskPicker}
                  title={t('addCustomShape')}
                  aria-label={t('addCustomShape')}
                  className={shapeButtonClass(false)}
                >
                  <Upload size={15} />
                </button>
              )}
            </div>
          </div>

          {customMask && (
            <div className="mt-1.5 flex justify-end">
              <button
                type="button"
                data-testid="layout-shape-replace"
                onClick={openMaskPicker}
                title={t('replaceCustomShape')}
                aria-label={t('replaceCustomShape')}
                className="inline-flex h-6 w-6 items-center justify-center rounded border border-[#2b322d] bg-[#151917] text-[#9aa59c] transition hover:border-[#c8ff4d]/50 hover:text-[#eef7db]"
              >
                <Upload size={12} />
              </button>
            </div>
          )}

          <input
            ref={customMaskInputRef}
            data-testid="layout-shape-mask-input"
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(event) => {
              void importMask(event.target.files?.[0])
              event.target.value = ''
            }}
          />

          {maskError && <p className="mt-1.5 text-[10px] text-[#e18b8b]">{maskError}</p>}

          {isShape && (
            <div className="mt-3 rounded border border-[#252b27] bg-[#0c100e] p-2">
              <div className="mb-1.5 text-[9px] uppercase tracking-[0.14em] text-[#7f8a81]">
                {t('shapeComposition')}
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                <button
                  type="button"
                  data-testid="shape-mode-independent"
                  onClick={() => setShapeMode('independent')}
                  title={t('shapeIndependent')}
                  aria-label={t('shapeIndependent')}
                  aria-pressed={shapeMode === 'independent'}
                  className={shapeButtonClass(shapeMode === 'independent')}
                >
                  <Split size={15} />
                </button>
                <button
                  type="button"
                  data-testid="shape-mode-outside-in"
                  onClick={() => setShapeMode('outside-in')}
                  title={t('shapeOutsideIn')}
                  aria-label={t('shapeOutsideIn')}
                  aria-pressed={shapeMode === 'outside-in'}
                  className={shapeButtonClass(shapeMode === 'outside-in')}
                >
                  <LogIn size={15} />
                </button>
                <button
                  type="button"
                  data-testid="shape-mode-inside-out"
                  onClick={() => setShapeMode('inside-out')}
                  title={t('shapeInsideOut')}
                  aria-label={t('shapeInsideOut')}
                  aria-pressed={shapeMode === 'inside-out'}
                  className={shapeButtonClass(shapeMode === 'inside-out')}
                >
                  <LogOut size={15} />
                </button>
              </div>
              <div className="mt-1.5 text-[9px] text-[#9aa59c]">{shapeModeLabel}</div>

              {isOrigin && (
                <div className="mt-2">
                  <div className="mb-1 flex items-center justify-between gap-2">
                    <span className="text-[10px] text-[#b7c0b7]">
                      {shapeMode === 'inside-out' ? t('shapeSpread') : t('shapeFade')}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono text-[10px] text-[#8d978f]">
                        {Math.round(shapeFade * 100)}%
                      </span>
                      <button
                        type="button"
                        data-testid="shape-fade-reset"
                        onClick={resetShapeFade}
                        title={t('resetShapeFade')}
                        aria-label={t('resetShapeFade')}
                        className="inline-flex h-5 w-5 items-center justify-center rounded border border-[#2b322d] bg-[#151917] text-[#9aa59c] transition hover:border-[#c8ff4d]/50 hover:text-[#eef7db]"
                      >
                        <RotateCcw size={11} />
                      </button>
                    </div>
                  </div>
                  <input
                    data-testid="shape-fade"
                    type="range"
                    min={0}
                    max={1}
                    step={0.01}
                    value={shapeFade}
                    onChange={(event) => setShapeFade(Number(event.target.value))}
                    className="term-range w-full"
                  />
                  <p className="mt-1 text-[9px] leading-relaxed text-[#7f8a81]">
                    {shapeMode === 'inside-out'
                      ? t('shapeSpreadHint')
                      : t('shapeFadeHint')}
                  </p>
                </div>
              )}
            </div>
          )}

          {isShape && (
            <p className="mt-2 text-[10px] leading-relaxed text-[#7f8a81]">
              {t('shapeHint')}
            </p>
          )}
        </div>

        {hasCuts && !isShape && (
          <>
            <div className="mb-1.5 text-[11px] text-[#b7c0b7]">{t('orientation')}</div>
            <div className="grid grid-cols-3 gap-1.5">
              <button
                type="button"
                data-testid="layout-orientation-vertical"
                onClick={() => setOrientation('vertical')}
                className={`inline-flex flex-col items-center justify-center gap-1 whitespace-nowrap rounded border px-1 py-2 text-[8px] uppercase tracking-normal transition ${
                  layout.orientation === 'vertical'
                    ? 'border-[#c8ff4d]/70 bg-[#c8ff4d]/15 text-[#eef7db]'
                    : 'border-[#2b322d] bg-[#151917] text-[#9aa59c] hover:border-[#c8ff4d]/40 hover:text-[#eef7db]'
                }`}
              >
                <Columns2 size={15} />
                {t('vertical')}
              </button>
              <button
                type="button"
                data-testid="layout-orientation-horizontal"
                onClick={() => setOrientation('horizontal')}
                className={`inline-flex flex-col items-center justify-center gap-1 whitespace-nowrap rounded border px-1 py-2 text-[8px] uppercase tracking-normal transition ${
                  layout.orientation === 'horizontal'
                    ? 'border-[#c8ff4d]/70 bg-[#c8ff4d]/15 text-[#eef7db]'
                    : 'border-[#2b322d] bg-[#151917] text-[#9aa59c] hover:border-[#c8ff4d]/40 hover:text-[#eef7db]'
                }`}
              >
                <Rows2 size={15} />
                {t('horizontal')}
              </button>
              <button
                type="button"
                data-testid="layout-orientation-diagonal"
                onClick={() => setOrientation('diagonal')}
                className={`inline-flex flex-col items-center justify-center gap-1 whitespace-nowrap rounded border px-1 py-2 text-[8px] uppercase tracking-normal transition ${
                  isDiagonal
                    ? 'border-[#c8ff4d]/70 bg-[#c8ff4d]/15 text-[#eef7db]'
                    : 'border-[#2b322d] bg-[#151917] text-[#9aa59c] hover:border-[#c8ff4d]/40 hover:text-[#eef7db]'
                }`}
              >
                <Slash size={15} />
                {t('diagonal')}
              </button>
            </div>
          </>
        )}
      </section>

      {isDiagonal && hasCuts && (
        <section className="border-t border-[#252b27] pt-4">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-[10px] font-medium uppercase tracking-[0.22em] text-[#8d978f]">
              {t('diagonal')}
            </h2>
          </div>
          <div className="mb-3 grid grid-cols-2 gap-1.5">
            <button
              type="button"
              data-testid="layout-direction-down"
              onClick={() => setDiagonalDirection('down')}
              className={`inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded border py-1.5 text-[9px] transition ${
                layout.diagonalDirection === 'down'
                  ? 'border-[#c8ff4d]/70 bg-[#c8ff4d]/15 text-[#eef7db]'
                  : 'border-[#2b322d] bg-[#151917] text-[#9aa59c] hover:border-[#c8ff4d]/40 hover:text-[#eef7db]'
              }`}
            >
              <ArrowDownRight size={13} />
              {t('diagonalDown')}
            </button>
            <button
              type="button"
              data-testid="layout-direction-up"
              onClick={() => setDiagonalDirection('up')}
              className={`inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded border py-1.5 text-[9px] transition ${
                layout.diagonalDirection === 'up'
                  ? 'border-[#c8ff4d]/70 bg-[#c8ff4d]/15 text-[#eef7db]'
                  : 'border-[#2b322d] bg-[#151917] text-[#9aa59c] hover:border-[#c8ff4d]/40 hover:text-[#eef7db]'
              }`}
            >
              <ArrowUpRight size={13} />
              {t('diagonalUp')}
            </button>
          </div>
          <p className="mt-2 text-[10px] leading-relaxed text-[#7f8a81]">
            {t('dragDiagonalHint')}
          </p>
        </section>
      )}

      {hasCuts && !isShape && (
        <section className="border-t border-[#252b27] pt-4">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-[10px] font-medium uppercase tracking-[0.22em] text-[#8d978f]">
              {t('distribution')}
            </h2>
          </div>
          <div className="flex flex-col gap-3">
            {layout.cuts.map((cut, index) => {
              const defaultCut = equalCuts(layout.count)[index]
              return (
                <div key={index} className="block">
                  <div className="mb-1.5 flex items-center justify-between gap-2">
                    <label
                      htmlFor={`layout-cut-input-${index}`}
                      className="text-[11px] text-[#b7c0b7]"
                    >
                      {t('cut')} {index + 1}
                    </label>
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono text-[10px] text-[#8d978f]">
                        {Math.round(cut * 100)}%
                      </span>
                      <button
                        type="button"
                        data-testid={`layout-reset-cut-${index + 1}`}
                        onClick={() => updateCut(index, defaultCut)}
                        className="inline-flex h-5 w-5 items-center justify-center rounded border border-[#2b322d] bg-[#151917] text-[#9aa59c] transition hover:border-[#c8ff4d]/50 hover:text-[#eef7db]"
                        title={t('resetCut')}
                        aria-label={t('resetCut')}
                      >
                        <RotateCcw size={11} />
                      </button>
                    </div>
                  </div>
                  <input
                    id={`layout-cut-input-${index}`}
                    type="range"
                    data-testid={`layout-cut-${index + 1}`}
                    min={MIN_FRACTION * 100}
                    max={(1 - MIN_FRACTION) * 100}
                    step={1}
                    value={cut * 100}
                    onChange={(event) =>
                      updateCut(index, Number(event.target.value) / 100)
                    }
                    className="term-range w-full"
                  />
                </div>
              )
            })}
          </div>
          <button
            type="button"
            data-testid="layout-reset-cuts"
            onClick={resetDistribution}
            className="term-secondary-button mt-3"
          >
            <RotateCcw size={13} />
            {t('resetDistribution')}
          </button>
        </section>
      )}

      {layout.count > 1 && !isShape && (
        <p className="text-[10px] leading-relaxed text-[#7f8a81]">{t('layoutHint')}</p>
      )}
    </div>
  )
}
