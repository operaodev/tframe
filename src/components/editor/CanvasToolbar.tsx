import { Maximize, Minus, Plus } from 'lucide-react'
import { useI18n } from '@/i18n/useI18n'
import { TextField } from '@/components/ui/inspector-fields'
import { useCanvasToolbar } from '@/components/editor/hooks/useCanvasToolbar'

export function CanvasToolbar() {
  const { t } = useI18n()
  const toolbar = useCanvasToolbar()

  return (
    <div
      data-testid="canvas-toolbar"
      className="relative flex h-11 shrink-0 items-center justify-end gap-3 border-b border-[#252b27] bg-[#0b0e0c] px-4"
    >
      <div className="flex items-center gap-1">
        <button
          type="button"
          data-testid="zoom-out"
          onClick={toolbar.zoomOut}
          title={t('zoomOut')}
          aria-label={t('zoomOut')}
          className="flex h-7 w-7 items-center justify-center rounded border border-[#2b322d] bg-[#151917] text-[#9aa59c] transition hover:border-[#c8ff4d]/50 hover:text-[#eef7db]"
        >
          <Minus size={13} />
        </button>
        <TextField
          testId="zoom-value"
          ariaLabel={t('zoom')}
          inputMode="numeric"
          align="center"
          mono
          value={toolbar.zoomText}
          onFocus={toolbar.onFocus}
          onChange={toolbar.onChange}
          onBlur={toolbar.onBlur}
          onKeyDown={toolbar.onKeyDown}
          className="!w-14 !px-1.5 !py-1 text-[10px]"
        />
        <button
          type="button"
          data-testid="zoom-in"
          onClick={toolbar.zoomIn}
          title={t('zoomIn')}
          aria-label={t('zoomIn')}
          className="flex h-7 w-7 items-center justify-center rounded border border-[#2b322d] bg-[#151917] text-[#9aa59c] transition hover:border-[#c8ff4d]/50 hover:text-[#eef7db]"
        >
          <Plus size={13} />
        </button>
        <button
          type="button"
          data-testid="zoom-fit"
          onClick={toolbar.fit}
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
