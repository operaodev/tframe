/** Borradores y commits de los campos de inspector. */
import { useState } from 'react'
import type { ChangeEvent, FocusEvent, KeyboardEvent } from 'react'

export type NumberFormat = 'int' | 'decimal' | 'percent'

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value))
}

function formatNumber(value: number, format: NumberFormat): string {
  if (format === 'percent') return `${Math.round(value * 100)}%`
  if (format === 'int') return String(Math.round(value))
  return String(Number(value.toFixed(2)))
}

function parseNumber(value: string, format: NumberFormat): number | null {
  const raw = value.trim().replace(',', '.')
  if (!raw) return null
  const cleaned = raw.replace('%', '')
  const parsed = Number(cleaned)
  if (!Number.isFinite(parsed)) return null
  if (format === 'percent') {
    return raw.includes('%') || parsed > 1 ? parsed / 100 : parsed
  }
  return parsed
}

function isSameValue(value: number, defaultValue: number): boolean {
  return Math.abs(value - defaultValue) < 1e-9
}

function normalizeHex(value: string): string | null {
  const clean = value.trim().replace(/^#/, '')
  if (!/^[0-9a-f]{6}$/i.test(clean)) return null
  return `#${clean.toLowerCase()}`
}

export function useNumberField({
  value,
  min,
  max,
  defaultValue,
  format = 'decimal',
  onChange,
}: {
  value: number
  min: number
  max: number
  defaultValue: number
  format?: NumberFormat
  onChange: (value: number) => void
}) {
  const [draft, setDraft] = useState(() => formatNumber(value, format))
  const [focused, setFocused] = useState(false)

  const commit = () => {
    const parsed = parseNumber(draft, format)
    if (parsed === null) {
      setDraft(formatNumber(value, format))
      setFocused(false)
      return
    }
    const next = clamp(parsed, min, max)
    onChange(next)
    setDraft(formatNumber(next, format))
    setFocused(false)
  }

  return {
    text: focused ? draft : formatNumber(value, format),
    isDefault: isSameValue(value, defaultValue),
    onChange: (event: ChangeEvent<HTMLInputElement>) => setDraft(event.target.value),
    onFocus: (event: FocusEvent<HTMLInputElement>) => {
      setFocused(true)
      setDraft(formatNumber(value, format))
      event.currentTarget.select()
    },
    onBlur: commit,
    onKeyDown: (event: KeyboardEvent<HTMLInputElement>) => {
      if (event.key === 'Enter') {
        event.currentTarget.blur()
      } else if (event.key === 'Escape') {
        setDraft(formatNumber(value, format))
        setFocused(false)
        event.currentTarget.blur()
      }
    },
  }
}

export function useColorField({
  value,
  defaultValue,
  onChange,
}: {
  value: string
  defaultValue: string
  onChange: (value: string) => void
}) {
  const [draft, setDraft] = useState(value)
  const [focused, setFocused] = useState(false)

  const commit = () => {
    const next = normalizeHex(draft)
    if (next) {
      onChange(next)
      setDraft(next)
    } else {
      setDraft(value)
    }
    setFocused(false)
  }

  return {
    text: focused ? draft : value,
    isDefault: value.toLowerCase() === defaultValue.toLowerCase(),
    onChange: (event: ChangeEvent<HTMLInputElement>) => setDraft(event.target.value),
    onFocus: (event: FocusEvent<HTMLInputElement>) => {
      setFocused(true)
      setDraft(value)
      event.currentTarget.select()
    },
    onBlur: commit,
    onKeyDown: (event: KeyboardEvent<HTMLInputElement>) => {
      if (event.key === 'Enter') event.currentTarget.blur()
      if (event.key === 'Escape') {
        setDraft(value)
        setFocused(false)
        event.currentTarget.blur()
      }
    },
    onColorChange: (event: ChangeEvent<HTMLInputElement>) => {
      onChange(event.target.value)
      setDraft(event.target.value)
    },
  }
}
