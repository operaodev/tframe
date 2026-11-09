/** Charsets, paletas y valores por defecto de los efectos. */
import { randomSeed } from '@/lib/random'
import type {
  BrickParams,
  CharsetId,
  CrtParams,
  EffectId,
  EffectParams,
  GlassParams,
  LedParams,
  PixelSortParams,
  PresetId,
  TerminalEffect,
  ThermalParams,
} from '@/lib/types'

export interface CharsetDefinition {
  chars: string
  randomFriendly: boolean
}

const MATRIX_CHARS =
  'ｦｧｨｩｪｫｬｭｮｯｰｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄﾅﾆﾇﾈﾉﾊﾋﾌﾍﾎﾏﾐﾑﾒﾓﾔﾕﾖﾗﾘﾙﾚﾛﾜﾝ0123456789+=*<>/\\|'

export const CHARSETS: Record<CharsetId, CharsetDefinition> = {
  matrix: { chars: MATRIX_CHARS, randomFriendly: true },
  ascii: { chars: ' .:-=+*#%@', randomFriendly: false },
  blocks: { chars: ' ░▒▓█', randomFriendly: false },
  custom: { chars: '', randomFriendly: false },
}

export const ASCII_FALLBACK = ' .:-=+*#%@'

export const FILTER_CHARSET: Record<EffectId, CharsetId> = {
  pixelart: 'blocks',
  matrix: 'matrix',
  ascii: 'custom',
  pixelsort: 'blocks',
  bricks: 'blocks',
  led: 'blocks',
  glass: 'blocks',
  thermal: 'blocks',
  crt: 'blocks',
  mask: 'blocks',
}

export const PALETTES_BY_EFFECT: Record<
  'pixelart' | 'matrix' | 'ascii' | 'led',
  StylePreset[]
> = {
  pixelart: [
    {
      id: 'pixel-lime',
      name: 'Lima',
      fg: '#c8ff4d',
      bg: '#090b08',
      accent: '#f3ffd5',
    },
    {
      id: 'pixel-gameboy',
      name: 'Game Boy',
      fg: '#9bbc0f',
      bg: '#0f1b0c',
      accent: '#cfe66a',
    },
    {
      id: 'pixel-amber',
      name: 'Ámbar',
      fg: '#ffb000',
      bg: '#0b0600',
      accent: '#ffe9b8',
    },
    {
      id: 'pixel-ice',
      name: 'Hielo',
      fg: '#8fdcff',
      bg: '#061016',
      accent: '#effdff',
    },
    {
      id: 'pixel-mono',
      name: 'Mono',
      fg: '#e8e8e8',
      bg: '#050505',
      accent: '#ffffff',
    },
  ],
  matrix: [
    {
      id: 'matrix-green',
      name: 'Matrix',
      fg: '#00ff41',
      bg: '#000000',
      accent: '#c8ffdc',
    },
    {
      id: 'matrix-amber',
      name: 'Amber CRT',
      fg: '#ffb000',
      bg: '#0b0600',
      accent: '#ffe9b8',
    },
    {
      id: 'matrix-ice',
      name: 'Ice',
      fg: '#8fdcff',
      bg: '#01070d',
      accent: '#ffffff',
    },
    {
      id: 'matrix-mono',
      name: 'Mono',
      fg: '#d7d7d7',
      bg: '#050505',
      accent: '#ffffff',
    },
    {
      id: 'matrix-blood',
      name: 'Blood',
      fg: '#ff3355',
      bg: '#080002',
      accent: '#ffd0d8',
    },
  ],
  ascii: [
    {
      id: 'ascii-mono',
      name: 'Mono',
      fg: '#d7d7d7',
      bg: '#050505',
      accent: '#ffffff',
    },
    {
      id: 'ascii-paper',
      name: 'Papel',
      fg: '#26281f',
      bg: '#f1eee4',
      accent: '#7a8a4a',
    },
    {
      id: 'ascii-phosphor',
      name: 'Fósforo',
      fg: '#37ff8b',
      bg: '#020604',
      accent: '#c8ffdc',
    },
    {
      id: 'ascii-amber',
      name: 'Ámbar',
      fg: '#ffb000',
      bg: '#0b0600',
      accent: '#ffe9b8',
    },
    {
      id: 'ascii-cyan',
      name: 'Cian',
      fg: '#8fdcff',
      bg: '#01070d',
      accent: '#ffffff',
    },
  ],
  led: [
    {
      id: 'led-amber',
      name: 'LED Ámbar',
      fg: '#ff8a00',
      bg: '#080501',
      accent: '#fff1c9',
    },
    {
      id: 'led-green',
      name: 'LED Verde',
      fg: '#39ff88',
      bg: '#020604',
      accent: '#d9ffe3',
    },
    {
      id: 'led-ice',
      name: 'LED Hielo',
      fg: '#8fdcff',
      bg: '#01070d',
      accent: '#ffffff',
    },
    {
      id: 'led-blood',
      name: 'LED Rojo',
      fg: '#ff3b5c',
      bg: '#080002',
      accent: '#ffd0d8',
    },
    {
      id: 'led-mono',
      name: 'LED Mono',
      fg: '#d7d7d7',
      bg: '#050505',
      accent: '#ffffff',
    },
  ],
}

export const FALLBACK_COLORS = {
  fg: '#d7d7d7',
  bg: '#050505',
  accent: '#ffffff',
}

export const DEFAULT_PALETTE_IDS: Partial<Record<EffectId, PresetId>> = {
  pixelart: 'pixel-lime',
  matrix: 'matrix-green',
  ascii: 'ascii-mono',
  led: 'led-amber',
}

export const PRESET_LOOKUP = new Map(
  Object.values(PALETTES_BY_EFFECT)
    .flat()
    .map((preset) => [preset.id, preset]),
)

export function palettesForEffect(effectId: EffectId): StylePreset[] {
  if (
    effectId === 'pixelart' ||
    effectId === 'matrix' ||
    effectId === 'ascii' ||
    effectId === 'led'
  ) {
    return PALETTES_BY_EFFECT[effectId]
  }
  return []
}

export function defaultPaletteForEffect(effectId: EffectId): StylePreset | null {
  const id = DEFAULT_PALETTE_IDS[effectId]
  return id ? (PRESET_LOOKUP.get(id) ?? null) : null
}

export function defaultPaletteIdForEffect(effectId: EffectId): PresetId | null {
  return defaultPaletteForEffect(effectId)?.id ?? null
}

export function paletteColorsForEffect(effectId: EffectId): {
  fg: string
  bg: string
  accent: string
} {
  const palette = defaultPaletteForEffect(effectId)
  return palette
    ? { fg: palette.fg, bg: palette.bg, accent: palette.accent }
    : FALLBACK_COLORS
}
export const DEFAULT_PIXEL_SORT_PARAMS: PixelSortParams = {
  direction: 'horizontal',
  threshold: 0.42,
  length: 0.72,
  bands: 0.42,
  displacement: 0.55,
  chroma: 0.22,
}

export const DEFAULT_BRICK_PARAMS: BrickParams = {
  gap: 0.16,
  bevel: 0.45,
  variation: 0.28,
  radius: 0.12,
  offset: true,
  shape: 'brick',
  animateSeed: false,
  motion: 0.45,
}

export const DEFAULT_LED_PARAMS: LedParams = {
  dotSize: 0.78,
  cutoff: 0.08,
}

export const DEFAULT_GLASS_PARAMS: GlassParams = {
  fragments: 10,
  jitter: 0.6,
  border: 0.4,
  refraction: 0.035,
  blur: 0.18,
  blurVariation: 0.8,
  tint: '#9bdcff',
  tintStrength: 0.16,
}

export const DEFAULT_THERMAL_PARAMS: ThermalParams = {
  sensitivity: 0.55,
  blur: 0.35,
  animate: false,
  variation: 0.25,
  duration: 3,
}

export const DEFAULT_CRT_PARAMS: CrtParams = {
  chromatic: 0.6,
  mask: 0.65,
  bloom: 0.55,
  vignette: 0.45,
}

export function defaultParamsFor(effectId: EffectId): EffectParams {
  if (effectId === 'pixelsort') return { ...DEFAULT_PIXEL_SORT_PARAMS }
  if (effectId === 'bricks') return { ...DEFAULT_BRICK_PARAMS }
  if (effectId === 'led') return { ...DEFAULT_LED_PARAMS }
  if (effectId === 'glass') return { ...DEFAULT_GLASS_PARAMS }
  if (effectId === 'thermal') return { ...DEFAULT_THERMAL_PARAMS }
  if (effectId === 'crt') return { ...DEFAULT_CRT_PARAMS }
  return {}
}

export function defaultColumnsFor(effectId: EffectId): number {
  if (effectId === 'bricks') return 48
  if (effectId === 'pixelsort') return 110
  if (effectId === 'led') return 56
  if (effectId === 'thermal') return 80
  if (effectId === 'crt') return 140
  return 90
}

export interface StylePreset {
  id: PresetId
  name: string
  fg: string
  bg: string
  accent: string
}

export const DEFAULT_EFFECT: Omit<TerminalEffect, 'seed' | 'name'> = {
  preset: 'matrix-green',
  filter: 'matrix',
  fg: '#00ff41',
  bg: '#000000',
  accent: '#c8ffdc',
  charset: 'matrix',
  customCharset: '',
  columns: 90,
  brightness: 1.05,
  contrast: 1.2,
  invert: false,
  randomGlyphs: false,
  sparkle: 0.035,
  sparkleSpeed: 1,
  glow: 0.6,
  scanlines: 0.35,
  params: {},
}

export function createDefaultEffect(
  name = 'Terminal 1',
  presetId?: PresetId,
  seed = randomSeed(),
  filter: EffectId = 'matrix',
): TerminalEffect {
  const palettes = palettesForEffect(filter)
  const palette =
    palettes.find((item) => item.id === presetId) ?? defaultPaletteForEffect(filter)
  const colors = palette ?? FALLBACK_COLORS

  return {
    ...DEFAULT_EFFECT,
    name,
    preset: palette?.id ?? DEFAULT_EFFECT.preset,
    filter,
    fg: colors.fg,
    bg: colors.bg,
    accent: colors.accent,
    charset: FILTER_CHARSET[filter],
    columns: defaultColumnsFor(filter),
    params: defaultParamsFor(filter),
    seed,
  }
}

export function applyPreset(effect: TerminalEffect, presetId: PresetId): TerminalEffect {
  const palettes = palettesForEffect(effect.filter)
  const preset =
    palettes.find((item) => item.id === presetId) ??
    defaultPaletteForEffect(effect.filter)
  if (!preset) return effect
  return {
    ...effect,
    preset: preset.id,
    fg: preset.fg,
    bg: preset.bg,
    accent: preset.accent,
  }
}

export function getCharset(effect: TerminalEffect): string[] {
  if (effect.charset === 'custom') {
    const custom = Array.from(effect.customCharset)
    return custom.length > 0 ? custom : Array.from(ASCII_FALLBACK)
  }
  return Array.from(CHARSETS[effect.charset].chars)
}
