/** Borradores controlados para inputs numéricos y de dimensión. */
import { useState } from 'react'
import type { ChangeEvent, FocusEvent, KeyboardEvent } from 'react'

export function useNumericDraft(value: number, onChange: (value: number) => void) {
  const [draft, setDraft] = useState(String(Math.round(value)))
  const [focused, setFocused] = useState(false)
  const text = focused ? draft : String(Math.round(value))

  return {
    text,
    onChange: (event: ChangeEvent<HTMLInputElement>) => setDraft(event.target.value),
    onFocus: (event: FocusEvent<HTMLInputElement>) => {
      setFocused(true)
      setDraft(String(Math.round(value)))
      event.currentTarget.select()
    },
    onBlur: () => {
      const parsed = Number(draft)
      if (Number.isFinite(parsed)) onChange(parsed)
      setFocused(false)
    },
    onKeyDown: (event: KeyboardEvent<HTMLInputElement>) => {
      if (event.key === 'Enter') event.currentTarget.blur()
    },
  }
}

export function useDimensionDraft(
  value: number,
  total: number,
  unit: 'px' | '%',
  onChange: (value: number) => void,
) {
  const display = (pixels: number) =>
    unit === '%'
      ? String(Math.round((pixels / Math.max(1, total)) * 100))
      : String(Math.round(pixels))
  const [draft, setDraft] = useState(() => display(value))
  const [focused, setFocused] = useState(false)

  return {
    text: focused ? draft : display(value),
    onChange: (event: ChangeEvent<HTMLInputElement>) => setDraft(event.target.value),
    onFocus: (event: FocusEvent<HTMLInputElement>) => {
      setFocused(true)
      setDraft(display(value))
      event.currentTarget.select()
    },
    onBlur: () => {
      const parsed = Number(draft)
      if (Number.isFinite(parsed)) {
        onChange(unit === '%' ? (parsed / 100) * total : parsed)
      }
      setFocused(false)
    },
    onKeyDown: (event: KeyboardEvent<HTMLInputElement>) => {
      if (event.key === 'Enter') event.currentTarget.blur()
    },
  }
}
