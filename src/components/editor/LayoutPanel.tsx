/** Controles de división de la capa: paneles, orientación y cortes. */
import {
  ArrowDownRight,
  ArrowUpRight,
  Columns2,
  RotateCcw,
  Rows2,
  Slash,
} from 'lucide-react'
import { useEditorStore } from '@/state/editorStore'
import { useI18n } from '@/i18n/useI18n'
import { MAX_PANES, MIN_FRACTION, equalCuts } from '@/lib/layout/layout'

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

  if (!layer) return null
  const layout = layer.layout
  const counts = Array.from({ length: MAX_PANES }, (_, index) => index + 1)
  const isDiagonal = layout.orientation === 'diagonal'
  const hasCuts = layout.count > 1

  return (
    <div data-testid="layout-panel" className="flex flex-col gap-5">
      <section>
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-[10px] font-medium uppercase tracking-[0.22em] text-[#8d978f]">
            {t('layout')}
          </h2>
        </div>

        <div className="mb-3">
          <div className="mb-1.5 flex items-center justify-between">
            <span className="text-[11px] text-[#b7c0b7]">{t('panes')}</span>
            <span className="font-mono text-[10px] text-[#8d978f]">{layout.count}</span>
          </div>
          <div data-testid="layout-panes-group" className="grid grid-cols-4 gap-1.5">
            {counts.map((count) => (
              <button
                key={count}
                type="button"
                data-testid={`layout-count-${count}`}
                onClick={() => setPaneCount(count)}
                aria-label={`${count}`}
                aria-pressed={layout.count === count}
                className={`rounded border py-1.5 font-mono text-[12px] transition ${
                  layout.count === count
                    ? 'border-[#c8ff4d]/70 bg-[#c8ff4d]/15 text-[#eef7db]'
                    : 'border-[#2b322d] bg-[#151917] text-[#9aa59c] hover:border-[#c8ff4d]/40 hover:text-[#eef7db]'
                }`}
              >
                {count}
              </button>
            ))}
          </div>
        </div>

        {hasCuts && (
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

      {hasCuts && (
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

      {hasCuts && (
        <p className="text-[10px] leading-relaxed text-[#7f8a81]">{t('layoutHint')}</p>
      )}
    </div>
  )
}
