import { useState } from 'react'
import { Maximize, Minus, Plus } from 'lucide-react'
import { useEditorStore } from '@/state/editorStore'
import { useI18n } from '@/i18n/useI18n'

export function CanvasToolbar() {
  const { t } = useI18n()
  const zoom = useEditorStore((state) => state.zoom)
  const setZoom = useEditorStore((state) => state.setZoom)
  const setAutoFit = useEditorStore((state) => state.setAutoFit)
  const [zoomDraft, setZoomDraft] = useState('')
  const [zoomFocused, setZoomFocused] = useState(false)

  const commitZoom = () => {
    const parsed = Number(zoomDraft.replace('%', ''))
    if (Number.isFinite(parsed)) {
      setZoom(Math.max(10, Math.min(400, parsed)) / 100)
    }
    setZoomFocused(false)
  }

  return (
    <div
      data-testid="canvas-toolbar"
      className="relative flex h-11 shrink-0 items-center justify-end gap-3 border-b border-[#252b27] bg-[#0b0e0c] px-4"
    >
      <div className="flex items-center gap-1">
        <button
          type="button"
          data-testid="zoom-out"
          onClick={() => setZoom(zoom / 1.15)}
          title={t('zoomOut')}
          aria-label={t('zoomOut')}
          className="flex h-7 w-7 items-center justify-center rounded border border-[#2b322d] bg-[#151917] text-[#9aa59c] transition hover:border-[#c8ff4d]/50 hover:text-[#eef7db]"
        >
          <Minus size={13} />
        </button>
        <input
          data-testid="zoom-value"
          type="text"
          inputMode="numeric"
          value={zoomFocused ? zoomDraft : `${Math.round(zoom * 100)}%`}
          onFocus={(event) => {
            setZoomFocused(true)
            setZoomDraft(`${Math.round(zoom * 100)}`)
            event.currentTarget.select()
          }}
          onChange={(event) => setZoomDraft(event.target.value)}
          onBlur={commitZoom}
          onKeyDown={(event) => {
            if (event.key === 'Enter') event.currentTarget.blur()
          }}
          aria-label={t('zoom')}
          className="term-input w-14 px-1.5 py-1 text-center font-mono text-[10px]"
        />
        <button
          type="button"
          data-testid="zoom-in"
          onClick={() => setZoom(zoom * 1.15)}
          title={t('zoomIn')}
          aria-label={t('zoomIn')}
          className="flex h-7 w-7 items-center justify-center rounded border border-[#2b322d] bg-[#151917] text-[#9aa59c] transition hover:border-[#c8ff4d]/50 hover:text-[#eef7db]"
        >
          <Plus size={13} />
        </button>
        <button
          type="button"
          data-testid="zoom-fit"
          onClick={() => setAutoFit(true)}
          title={t('zoomFit')}
          aria-label={t('zoomFit')}
          className="ml-1 flex h-7 w-7 items-center justify-center rounded border border-[#2b322d] bg-[#151917] text-[#9aa59c] transition hover:border-[#c8ff4d]/50 hover:text-[#eef7db]"
        >
          <Maximize size={13} />
        </button>
      </div>
    </div>
  )
}
