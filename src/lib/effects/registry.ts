/** Registro de efectos y fábrica de renderers. */
import type { EffectId } from '@/lib/types'
import { AsciiEffect } from '@/lib/effects/AsciiEffect'
import { BrickEffect } from '@/lib/effects/BrickEffect'
import { CrtEffect } from '@/lib/effects/CrtEffect'
import { GlassEffect } from '@/lib/effects/GlassEffect'
import { LedEffect } from '@/lib/effects/LedEffect'
import { MaskEffect } from '@/lib/effects/MaskEffect'
import { MatrixEffect } from '@/lib/effects/MatrixEffect'
import { PixelArtEffect } from '@/lib/effects/PixelArtEffect'
import { PixelSortEffect } from '@/lib/effects/PixelSortEffect'
import { ThermalEffect } from '@/lib/effects/ThermalEffect'
import type {
  EffectDefinition,
  EffectRenderer,
  EffectRenderOptions,
} from '@/lib/effects/types'

export const EFFECT_DEFINITIONS: Record<EffectId, EffectDefinition> = {
  pixelart: {
    id: 'pixelart',
    labelKey: 'filterPixelart',
    usesFonts: false,
    textCode: false,
    create: (options) => new PixelArtEffect(options),
  },
  matrix: {
    id: 'matrix',
    labelKey: 'filterMatrix',
    usesFonts: true,
    textCode: true,
    create: (options) => new MatrixEffect(options),
  },
  ascii: {
    id: 'ascii',
    labelKey: 'filterAscii',
    usesFonts: true,
    textCode: true,
    create: (options) => new AsciiEffect(options),
  },
  pixelsort: {
    id: 'pixelsort',
    labelKey: 'effectPixelsort',
    usesFonts: false,
    textCode: false,
    create: (options) => new PixelSortEffect(options),
  },
  bricks: {
    id: 'bricks',
    labelKey: 'effectBricks',
    usesFonts: false,
    textCode: false,
    create: (options) => new BrickEffect(options),
  },
  led: {
    id: 'led',
    labelKey: 'effectLed',
    usesFonts: false,
    textCode: false,
    create: (options) => new LedEffect(options),
  },
  glass: {
    id: 'glass',
    labelKey: 'effectGlass',
    usesFonts: false,
    textCode: false,
    create: (options) => new GlassEffect(options),
  },
  thermal: {
    id: 'thermal',
    labelKey: 'effectThermal',
    usesFonts: false,
    textCode: false,
    create: (options) => new ThermalEffect(options),
  },
  crt: {
    id: 'crt',
    labelKey: 'effectCrt',
    usesFonts: false,
    textCode: false,
    create: (options) => new CrtEffect(options),
  },
  mask: {
    id: 'mask',
    labelKey: 'filterMask',
    usesFonts: false,
    textCode: false,
    create: (options) => new MaskEffect(options),
  },
}

export const EFFECT_IDS = Object.keys(EFFECT_DEFINITIONS) as EffectId[]

export function getEffectDefinition(id: EffectId): EffectDefinition {
  return EFFECT_DEFINITIONS[id] ?? EFFECT_DEFINITIONS.matrix
}

export function createEffectRenderer(options: EffectRenderOptions): EffectRenderer {
  return getEffectDefinition(options.effect.filter).create(options)
}
