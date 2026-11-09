import { useState } from 'react'
import { RotateCcw } from 'lucide-react'
import { useEditorStore } from '@/state/editorStore'
import { useI18n } from '@/i18n/useI18n'

const ASPECTS = [
  { label: '16:9', value: 16 / 9 },
  { label: '9:16', value: 9 / 16 },
  { label: '1:1', value: 1 },
  { label: '4:5', value: 4 / 5 },
  { label: '3:2', value: 3 / 2 },
]

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value))
}

export function ProjectPanel() {
  const { t } = useI18n()
  const canvas = useEditorStore((state) => state.canvas)
  const setCanvasSize = useEditorStore((state) => state.setCanvasSize)
  const setCanvasOpacity = useEditorStore((state) => state.setCanvasOpacity)
  const [widthDraft, setWidthDraft] = useState(String(canvas.width))
  const [heightDraft, setHeightDraft] = useState(String(canvas.height))
  const [focused, setFocused] = useState<'width' | 'height' | null>(null)

  const aspectValue = canvas.width / canvas.height
  const preset = ASPECTS.find((item) => Math.abs(item.value - aspectValue) < 0.005)

  const commitSize = () => {
    const width = Number(widthDraft)
    const height = Number(heightDraft)
    if (Number.isFinite(width) && Number.isFinite(height)) {
      setCanvasSize(clamp(width, 160, 4096), clamp(height, 160, 4096))
    } else {
      setWidthDraft(String(canvas.width))
      setHeightDraft(String(canvas.height))
    }
    setFocused(null)
  }

  const selectAspect = (value: string) => {
    const ratio = ASPECTS.find((item) => item.label === value)?.value
    if (!ratio) return
    const height = Math.round(canvas.width / ratio)
    setHeightDraft(String(height))
    setCanvasSize(canvas.width, height)
  }

  return (
    <section data-testid="project-panel" className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <h2 className="text-[10px] font-medium uppercase tracking-[0.22em] text-[#8d978f]">
          {t('project')}
        </h2>
        <button
          type="button"
          data-testid="project-reset"
          onClick={() => {
            setWidthDraft('1600')
            setHeightDraft('900')
            setCanvasSize(1600, 900)
            setCanvasOpacity(1)
          }}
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
          {ASPECTS.map((item) => (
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
