/**
 * Tema de TFRAMES: neutro, preciso y con acento azul de herramienta de diseño.
 * Extiende el tema neutral de Astryx para conservar el resto de tokens.
 */
import { defineTheme } from '@astryxdesign/core/theme'
import { neutralTheme } from '@astryxdesign/theme-neutral'

export const tframesTheme = defineTheme({
  name: 'tframes',
  extends: neutralTheme,

  typography: {
    scale: { base: 14, ratio: 1.2 },
    body: {
      family: 'Manrope Variable',
      fallbacks:
        'Manrope, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
    },
    heading: {
      family: 'Space Grotesk Variable',
      fallbacks:
        'Space Grotesk, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
      weights: { 3: 'bold', 4: 'bold' },
    },
    code: {
      family: 'JetBrains Mono',
      fallbacks: '"Cascadia Mono", Consolas, ui-monospace, monospace',
    },
  },

  motion: { fast: 120, medium: 280, slow: 640, ratio: 0.75, character: 'crisp' },

  tokens: {
    // Acento azul de herramienta: selección, enlaces y acción principal.
    '--color-accent': ['#0d99ff', '#4ab3ff'],
    '--color-accent-muted': ['#0d99ff1f', '#4ab3ff29'],
    '--color-on-accent': ['#ffffff', '#06131f'],
    '--color-text-accent': ['#0b74b8', '#93d2ff'],
    '--color-icon-accent': ['#0d8ee9', '#6bc3ff'],

    // Lienzo claro y estudio oscuro.
    '--color-background-body': ['#f7f8fa', '#0e0f11'],
    '--color-background-surface': ['#ffffff', '#16181b'],
    '--color-background-card': ['#ffffff', '#1a1c20'],
    '--color-background-popover': ['#ffffff', '#202328'],
    '--color-background-muted': ['#0a13170a', '#ffffff0d'],

    '--color-text-primary': ['#0b0f14', '#f4f6f8'],
    '--color-text-secondary': ['#58616c', '#a6adb6'],
    '--color-border': ['#0a131716', '#ffffff1a'],
    '--color-border-emphasized': ['#d6dbe2', '#34383e'],
    '--color-shadow': ['rgba(15, 23, 42, 0.08)', 'rgba(0, 0, 0, 0.45)'],

    // Escala editorial para portada, sin salir del sistema tipográfico.
    '--text-display-1-size': '3.75rem',
    '--text-display-1-leading': '1.02',
    '--text-display-1-weight': '500',
    '--text-display-2-size': '2.5rem',
    '--text-display-2-leading': '1.08',
    '--text-display-2-weight': '500',
    '--text-display-3-size': '1.9rem',
    '--text-display-3-leading': '1.12',
    '--text-display-3-weight': '500',

    // Radios contenidos, como las esquinas de una mesa de trabajo.
    '--radius-inner': '0.375rem',
    '--radius-element': '0.5rem',
    '--radius-container': '0.75rem',
    '--radius-page': '1rem',
  },
})
