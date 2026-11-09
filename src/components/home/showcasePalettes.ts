export interface ShowcasePalette {
  id: string
  label: string
  fg: string
  bg: string
  accent: string
}

export const SHOWCASE_PALETTES: ShowcasePalette[] = [
  { id: 'lime', label: 'Lime', fg: '#c8ff4d', bg: '#090b08', accent: '#f3ffd5' },
  { id: 'ice', label: 'Ice', fg: '#8fe6ff', bg: '#061016', accent: '#effdff' },
  { id: 'amber', label: 'Amber', fg: '#ffc35c', bg: '#0e0904', accent: '#fff0c7' },
]
