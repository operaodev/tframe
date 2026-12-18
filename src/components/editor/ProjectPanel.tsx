import { RotateCcw } from 'lucide-react'
import { useI18n } from '@/i18n/useI18n'
import { RangeField, SelectField, TextField } from '@/components/ui/inspector-fields'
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
        <TextField
          label={t('width')}
          testId="project-width"
          inputMode="numeric"
          mono
          value={focused === 'width' ? widthDraft : String(Math.round(canvas.width))}
          onFocus={(event) => {
            setFocused('width')
            setWidthDraft(String(Math.round(canvas.width)))
            event.currentTarget.select()
          }}
          onChange={setWidthDraft}
          onBlur={commitSize}
          onKeyDown={(event) => {
            if (event.key === 'Enter') event.currentTarget.blur()
          }}
        />
        <TextField
          label={t('height')}
          testId="project-height"
          inputMode="numeric"
          mono
          value={focused === 'height' ? heightDraft : String(Math.round(canvas.height))}
          onFocus={(event) => {
            setFocused('height')
            setHeightDraft(String(Math.round(canvas.height)))
            event.currentTarget.select()
          }}
          onChange={setHeightDraft}
          onBlur={commitSize}
          onKeyDown={(event) => {
            if (event.key === 'Enter') event.currentTarget.blur()
          }}
        />
      </div>

      <SelectField
        label={t('aspectRatio')}
        testId="project-aspect"
        value={preset?.label ?? 'custom'}
        options={[
          ...aspects.map((item) => ({ value: item.label, label: item.label })),
          { value: 'custom', label: t('custom') },
        ]}
        onChange={selectAspect}
      />

      <RangeField
        label={t('globalOpacity')}
        testId="global-opacity"
        value={canvas.opacity}
        min={0}
        max={1}
        step={0.01}
        formatValue={(value) => `${Math.round(value * 100)}%`}
        onChange={setCanvasOpacity}
      />
    </section>
  )
}
