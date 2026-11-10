import { RotateCcw } from 'lucide-react'
import { useI18n } from '@/i18n/useI18n'
import { useProjectPanel } from '@/components/editor/hooks/useProjectPanel'

export function ProjectPanel() {
  const { t } = useI18n()
  const {
    aspects,
    canvas,
    preset,
    widthDraft,
    heightDraft,
    focused,
    setWidthDraft,
    setHeightDraft,
    setFocused,
    commitSize,
    selectAspect,
    setCanvasOpacity,
    reset,
  } = useProjectPanel()

  return (
    <section data-testid="project-panel" className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <h2 className="text-[10px] font-medium uppercase tracking-[0.22em] text-[#8d978f]">
          {t('project')}
        </h2>
        <button
          type="button"
          data-testid="project-reset"
          onClick={reset}
          title={t('resetProject')}
          aria-label={t('resetProject')}
          className="flex h-6 w-6 items-center justify-center rounded border border-[#2b322d] bg-[#151917] text-[#9aa59c] transition hover:border-[#c8ff4d]/50 hover:text-[#eef7db]"
        >
          <RotateCcw size={12} />
        </button>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <label className="block">
          <span className="mb-1 block text-[10px] text-[#7f8a81]">{t('width')}</span>
          <input
            data-testid="project-width"
            type="text"
            inputMode="numeric"
            value={focused === 'width' ? widthDraft : String(Math.round(canvas.width))}
            onFocus={(event) => {
              setFocused('width')
              setWidthDraft(String(Math.round(canvas.width)))
              event.currentTarget.select()
            }}
            onChange={(event) => setWidthDraft(event.target.value)}
            onBlur={commitSize}
            onKeyDown={(event) => {
              if (event.key === 'Enter') event.currentTarget.blur()
            }}
            className="term-input font-mono text-[11px]"
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-[10px] text-[#7f8a81]">{t('height')}</span>
          <input
            data-testid="project-height"
            type="text"
            inputMode="numeric"
            value={focused === 'height' ? heightDraft : String(Math.round(canvas.height))}
            onFocus={(event) => {
              setFocused('height')
              setHeightDraft(String(Math.round(canvas.height)))
              event.currentTarget.select()
            }}
            onChange={(event) => setHeightDraft(event.target.value)}
            onBlur={commitSize}
            onKeyDown={(event) => {
              if (event.key === 'Enter') event.currentTarget.blur()
            }}
            className="term-input font-mono text-[11px]"
          />
        </label>
      </div>

      <label className="block">
        <span className="mb-1 block text-[10px] text-[#7f8a81]">{t('aspectRatio')}</span>
        <select
          data-testid="project-aspect"
          value={preset?.label ?? 'custom'}
          onChange={(event) => selectAspect(event.target.value)}
          className="term-input"
        >
          {aspects.map((item) => (
            <option key={item.label} value={item.label}>
              {item.label}
            </option>
          ))}
          <option value="custom">{t('custom')}</option>
        </select>
      </label>

      <label className="block">
        <div className="mb-1 flex items-center justify-between">
          <span className="text-[10px] text-[#7f8a81]">{t('globalOpacity')}</span>
          <span className="font-mono text-[10px] text-[#8d978f]">
            {Math.round(canvas.opacity * 100)}%
          </span>
        </div>
        <input
          data-testid="global-opacity"
          type="range"
          min={0}
          max={1}
          step={0.01}
          value={canvas.opacity}
          onChange={(event) => setCanvasOpacity(Number(event.target.value))}
          className="term-range w-full"
        />
      </label>
    </section>
  )
}
