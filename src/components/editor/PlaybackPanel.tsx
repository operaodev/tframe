import { Pause, Play } from 'lucide-react'
import { useEditorStore } from '@/state/editorStore'
import { useI18n } from '@/i18n/useI18n'

export function PlaybackPanel() {
  const { t } = useI18n()
  const playing = useEditorStore((state) => state.playing)
  const setPlaying = useEditorStore((state) => state.setPlaying)
  const fps = useEditorStore((state) => state.fps)
  const setFps = useEditorStore((state) => state.setFps)

  return (
    <section
      data-testid="rec-panel"
      className="rounded-lg border border-[#252b27] bg-[#0b0e0c] p-3"
    >
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          data-testid="playback-toggle"
          onClick={() => setPlaying(!playing)}
          aria-pressed={playing}
          aria-label={playing ? t('pause') : t('play')}
          title={playing ? t('pause') : t('play')}
          className="inline-flex items-center gap-2 rounded-md border border-[#c8ff4d]/40 bg-[#c8ff4d]/12 px-3 py-1.5 text-[11px] font-medium text-[#eef7db] transition hover:border-[#c8ff4d]/70 hover:bg-[#c8ff4d]/20"
        >
          {playing ? <Pause size={13} /> : <Play size={13} />}
          <span>{playing ? t('pause') : t('play')}</span>
        </button>

        <label className="flex items-center gap-1.5 text-[9px] uppercase tracking-[0.14em] text-[#7f8a81]">
          <span>FPS</span>
          <select
            data-testid="fps-select"
            value={fps}
            onChange={(event) => setFps(Number(event.target.value))}
            className="rounded border border-[#2b322d] bg-[#151917] px-1.5 py-0.5 font-mono text-[10px] text-[#b9c2b9] outline-none"
          >
            {[12, 15, 20, 24, 30].map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="mt-2 flex items-center justify-between gap-2 border-t border-[#202622] pt-2 text-[9px] uppercase tracking-[0.14em] text-[#7f8a81]">
        <span className="inline-flex items-center gap-1.5">
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              playing
                ? 'bg-[#c8ff4d] shadow-[0_0_8px_rgba(200,255,77,0.8)]'
                : 'bg-[#5f6f66]'
            }`}
          />
          {playing ? t('playing') : t('paused')}
        </span>
        <span className="font-mono">{fps} fps</span>
      </div>
    </section>
  )
}
