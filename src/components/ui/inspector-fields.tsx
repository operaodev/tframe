import type { ReactNode } from 'react'
import { RotateCcw } from 'lucide-react'
import { useI18n } from '@/i18n/useI18n'
import { useColorField, useNumberField } from '@/components/ui/hooks/useInspectorFields'
import type { NumberFormat } from '@/components/ui/hooks/useInspectorFields'

export type { NumberFormat }

/** Bloque visual reutilizable para agrupar controles del inspector. */
export function Section({
  title,
  children,
  action,
}: {
  title: string
  children: ReactNode
  action?: ReactNode
}) {
  return (
    <section className="border-t border-[#252b27] pt-4 first:border-t-0 first:pt-0">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h3 className="text-[10px] font-medium uppercase tracking-[0.2em] text-[#8d978f]">
          {title}
        </h3>
        {action}
      </div>
      <div className="flex flex-col gap-3">{children}</div>
    </section>
  )
}

/** Botón compacto para devolver un campo a su valor por defecto. */
export function ResetButton({
  label,
  onClick,
  disabled,
  testId,
}: {
  label: string
  onClick: () => void
  disabled?: boolean
  testId?: string
}) {
  const { t } = useI18n()
  const message = `${t('resetField')} ${label}`
  return (
    <button
      type="button"
      data-testid={testId}
      onClick={onClick}
      disabled={disabled}
      title={message}
      aria-label={message}
      className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded text-[#7f8a81] transition hover:bg-[#c8ff4d]/10 hover:text-[#c8ff4d] disabled:cursor-default disabled:opacity-25"
    >
      <RotateCcw size={11} />
    </button>
  )
}

/** Campo numérico con slider, entrada de texto y reset individual. */
export function NumberField({
  label,
  value,
  min,
  max,
  step,
  defaultValue,
  format = 'decimal',
  onChange,
  testId,
}: {
  label: string
  value: number
  min: number
  max: number
  step: number
  defaultValue: number
  format?: NumberFormat
  onChange: (value: number) => void
  testId?: string
}) {
  const field = useNumberField({
    value,
    min,
    max,
    defaultValue,
    format,
    onChange,
  })

  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <span className="text-[11px] text-[#b7c0b7]">{label}</span>
        <div className="flex items-center gap-1">
          <input
            data-testid={testId ? `${testId}-value` : undefined}
            type="text"
            inputMode="decimal"
            value={field.text}
            onChange={field.onChange}
            onFocus={field.onFocus}
            onBlur={field.onBlur}
            onKeyDown={field.onKeyDown}
            aria-label={label}
            className="term-input w-14 px-1.5 py-1 text-right font-mono text-[10px]"
          />
          <ResetButton
            label={label}
            testId={testId ? `${testId}-reset` : undefined}
            onClick={() => onChange(defaultValue)}
            disabled={field.isDefault}
          />
        </div>
      </div>
      <input
        data-testid={testId}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        className="term-range w-full"
      />
    </div>
  )
}

/** Interruptor booleano con reset opcional. */
export function Toggle({
  label,
  hint,
  checked,
  defaultValue,
  onChange,
  testId,
}: {
  label: string
  hint?: string
  checked: boolean
  defaultValue?: boolean
  onChange: (checked: boolean) => void
  testId?: string
}) {
  return (
    <div className="flex items-start justify-between gap-2">
      <label className="flex cursor-pointer items-start gap-2.5">
        <input
          data-testid={testId}
          type="checkbox"
          checked={checked}
          onChange={(event) => onChange(event.target.checked)}
          className="term-checkbox mt-0.5"
        />
        <span>
          <span className="block text-[11px] text-[#b7c0b7]">{label}</span>
          {hint && (
            <span className="mt-0.5 block text-[10px] leading-relaxed text-[#7f8a81]">
              {hint}
            </span>
          )}
        </span>
      </label>
      {defaultValue !== undefined && (
        <ResetButton
          label={label}
          testId={testId ? `${testId}-reset` : undefined}
          onClick={() => onChange(defaultValue)}
          disabled={checked === defaultValue}
        />
      )}
    </div>
  )
}

/** Selector tipado con reset opcional. */
export function SelectField<T extends string>({
  label,
  value,
  options,
  defaultValue,
  onChange,
  testId,
}: {
  label: string
  value: T
  options: Array<{ value: T; label: string }>
  defaultValue: T
  onChange: (value: T) => void
  testId?: string
}) {
  return (
    <div>
      <div className="mb-1 flex items-center justify-between gap-2">
        <span className="text-[10px] text-[#7f8a81]">{label}</span>
        <ResetButton
          label={label}
          testId={testId ? `${testId}-reset` : undefined}
          onClick={() => onChange(defaultValue)}
          disabled={value === defaultValue}
        />
      </div>
      <select
        data-testid={testId}
        value={value}
        onChange={(event) => onChange(event.target.value as T)}
        className="term-input w-full"
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  )
}

/** Campo de color con entrada hexadecimal, selector nativo y reset. */
export function ColorField({
  label,
  value,
  defaultValue,
  onChange,
  testId,
}: {
  label: string
  value: string
  defaultValue: string
  onChange: (value: string) => void
  testId?: string
}) {
  const field = useColorField({ value, defaultValue, onChange })

  return (
    <div className="flex items-center justify-between gap-2">
      <span className="text-[11px] text-[#b7c0b7]">{label}</span>
      <span className="flex items-center gap-1">
        <input
          data-testid={testId ? `${testId}-text` : undefined}
          type="text"
          value={field.text}
          onChange={field.onChange}
          onFocus={field.onFocus}
          onBlur={field.onBlur}
          onKeyDown={field.onKeyDown}
          aria-label={label}
          className="term-input w-[76px] px-1.5 py-1 text-right font-mono text-[10px] uppercase"
        />
        <span className="relative h-6 w-8 overflow-hidden rounded border border-[#2b4035]">
          <input
            data-testid={testId}
            type="color"
            value={value}
            onChange={field.onColorChange}
            className="absolute -inset-2 h-12 w-14 cursor-pointer border-0 bg-transparent p-0"
          />
        </span>
        <ResetButton
          label={label}
          testId={testId ? `${testId}-reset` : undefined}
          onClick={() => onChange(defaultValue)}
          disabled={field.isDefault}
        />
      </span>
    </div>
  )
}
