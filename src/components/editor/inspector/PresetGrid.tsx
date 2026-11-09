import type { PresetId } from '@/lib/types'
import type { palettesForEffect } from '@/lib/ascii/presets'

/** Rejilla de paletas disponibles para el efecto activo. */
export function PresetGrid({
  palettes,
  activePreset,
  onSelect,
}: {
  palettes: ReturnType<typeof palettesForEffect>
  activePreset?: PresetId
  onSelect: (preset: PresetId) => void
}) {
  return (
    <div className="grid grid-cols-3 gap-2">
      {palettes.map((preset) => {
        const active = activePreset === preset.id
        return (
          <button
            key={preset.id}
            type="button"
            data-testid={`preset-${preset.id}`}
            onClick={() => onSelect(preset.id)}
            className={`group overflow-hidden rounded border text-left transition ${
              active
                ? 'border-[#c8ff4d]/70 ring-1 ring-[#c8ff4d]/30'
                : 'border-[#2b322d] hover:border-[#c8ff4d]/40'
            }`}
            title={preset.name}
          >
            <div
              className="flex h-9 items-center justify-center font-mono text-[10px]"
              style={{
                background: preset.bg,
                color: preset.fg,
                textShadow: `0 0 8px ${preset.fg}`,
              }}
            >
              ｱｲｳ 01
            </div>
            <div className="flex items-center justify-between gap-1 border-t border-[#202622] bg-[#080e0b] px-1.5 py-1">
              <span className="truncate text-[9px] uppercase tracking-[0.08em] text-[#a9b3aa]">
                {preset.name}
              </span>
              <span
                className="h-1.5 w-1.5 shrink-0 rounded-full"
                style={{ background: preset.accent }}
              />
            </div>
          </button>
        )
      })}
    </div>
  )
}
