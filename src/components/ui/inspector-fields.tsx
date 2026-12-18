import type { FocusEvent, KeyboardEvent, ReactNode } from 'react'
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
  defaultValue?: T
  onChange: (value: T) => void
  testId?: string
}) {
  const canReset = defaultValue !== undefined

  return (
    <div>
      <div className="mb-1 flex items-center justify-between gap-2">
        <span className="text-[10px] text-[#7f8a81]">{label}</span>
        {canReset && (
          <ResetButton
            label={label}
            testId={testId ? `${testId}-reset` : undefined}
            onClick={() => onChange(defaultValue)}
            disabled={value === defaultValue}
          />
        )}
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

/** Selector en línea: etiqueta a la izquierda (40%) y control a la derecha (60%). */
export function InlineSelectField<T extends string>({
  label,
  value,
  options,
  onChange,
  testId,
}: {
  label: string
  value: T
  options: ReadonlyArray<{ value: T; label: string }>
  onChange: (value: T) => void
  testId?: string
}) {
  return (
    <div className="grid grid-cols-[2fr_3fr] items-center gap-2">
      <span className="text-[10px] text-[#7f8a81]">{label}</span>
      <select
        data-testid={testId}
        value={value}
        onChange={(event) => onChange(event.target.value as T)}
        className="term-input w-full py-1 text-[10px]"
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
/** Entrada de texto reutilizable, con variantes para inspector y toolbar. */
export function TextField({
  label,
  value,
  onChange,
  onFocus,
  onBlur,
  onKeyDown,
  testId,
  inputMode,
  align = 'left',
  mono = false,
  uppercase = false,
  ariaLabel,
  className = '',
  wrapperClassName = '',
}: {
  label?: string
  value: string
  onChange: (value: string) => void
  onFocus?: (event: FocusEvent<HTMLInputElement>) => void
  onBlur?: (event: FocusEvent<HTMLInputElement>) => void
  onKeyDown?: (event: KeyboardEvent<HTMLInputElement>) => void
  testId?: string
  inputMode?: 'none' | 'text' | 'tel' | 'url' | 'email' | 'numeric' | 'decimal' | 'search'
  align?: 'left' | 'center' | 'right'
  mono?: boolean
  uppercase?: boolean
  ariaLabel?: string
  className?: string
  wrapperClassName?: string
}) {
  const alignment =
    align === 'right' ? 'text-right' : align === 'center' ? 'text-center' : ''

  return (
    <label className={`block ${wrapperClassName}`}>
      {label && <span className="mb-1 block text-[10px] text-[#7f8a81]">{label}</span>}
      <input
        data-testid={testId}
        type="text"
        inputMode={inputMode}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onFocus={onFocus}
        onBlur={onBlur}
        onKeyDown={onKeyDown}
        aria-label={ariaLabel ?? label}
        className={`term-input ${alignment} ${mono ? 'font-mono text-[11px]' : ''} ${
          uppercase ? 'uppercase' : ''
        } ${className}`}
      />
    </label>
  )
}

/** Slider reutilizable con etiqueta, valor formateado y reset opcional. */
export function RangeField({
  label,
  value,
  min,
  max,
  step,
  onChange,
  testId,
  formatValue,
  defaultValue,
  onReset,
  resetTestId,
  action,
  className = 'term-range w-full',
  disabled = false,
}: {
  label?: string
  value: number
  min: number
  max: number
  step: number
  onChange: (value: number) => void
  testId?: string
  formatValue?: (value: number) => string
  defaultValue?: number
  onReset?: () => void
  resetTestId?: string
  action?: ReactNode
  className?: string
  disabled?: boolean
}) {
  const canReset = onReset !== undefined
  return (
    <div>
      {(label || formatValue || canReset || action) && (
        <div className="flex items-center justify-between gap-2">
          <span className="text-[10px] text-[#7f8a81]">{label}</span>
          <span className="flex items-center gap-1.5">
            {formatValue && (
              <span className="font-mono text-[10px] text-[#8d978f]">
                {formatValue(value)}
              </span>
            )}
            {canReset && (
              <ResetButton
                label={label ?? ''}
                testId={resetTestId}
                onClick={onReset}
                disabled={defaultValue !== undefined && value === defaultValue}
              />
            )}
            {action}
          </span>
        </div>
      )}
      <input
        data-testid={testId}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        disabled={disabled}
        className={className}
      />
    </div>
  )
}

/** Casilla simple con etiqueta a la izquierda. */
export function CheckboxField({
  label,
  checked,
  onChange,
  testId,
  hint,
}: {
  label: string
  checked: boolean
  onChange: (checked: boolean) => void
  testId?: string
  hint?: string
}) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-2 text-[11px] text-[#b7c0b7]">
      <span>
        {label}
        {hint && (
          <span className="mt-0.5 block text-[10px] leading-relaxed text-[#7f8a81]">
            {hint}
          </span>
        )}
      </span>
      <input
        data-testid={testId}
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="term-checkbox"
      />
    </label>
  )
}

/** Campo numérico porcentual expresado como 0-1 en el dominio. */
export function PercentField({
  label,
  value,
  onChange,
  testId,
}: {
  label: string
  value: number
  onChange: (value: number) => void
  testId?: string
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-[10px] text-[#7f8a81]">{label}</span>
      <input
        data-testid={testId}
        type="number"
        min={0}
        max={100}
        step={1}
        value={Math.round(value * 100)}
        onChange={(event) => {
          const parsed = Number(event.target.value)
          if (Number.isFinite(parsed)) onChange(parsed / 100)
        }}
        className="term-input w-full px-1.5 py-1 text-right font-mono text-[10px]"
      />
    </label>
  )
}

/** Área de texto reutilizable para charsets y contenido libre. */
export function TextAreaField({
  label,
  value,
  onChange,
  testId,
  rows = 3,
  mono = false,
  placeholder,
}: {
  label: string
  value: string
  onChange: (value: string) => void
  testId?: string
  rows?: number
  mono?: boolean
  placeholder?: string
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-[10px] text-[#7f8a81]">{label}</span>
      <textarea
        data-testid={testId}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        rows={rows}
        placeholder={placeholder}
        className={`term-input w-full resize-none ${mono ? 'font-mono' : ''}`}
      />
    </label>
  )
}

/** Campo de color con entrada hexadecimal, selector nativo y reset opcional. */
export function ColorField({
  label,
  value,
  defaultValue,
  onChange,
  testId,
}: {
  label: string
  value: string
  defaultValue?: string
  onChange: (value: string) => void
  testId?: string
}) {
  const field = useColorField({ value, defaultValue: defaultValue ?? value, onChange })
  const canReset = defaultValue !== undefined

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
        {canReset && (
          <ResetButton
            label={label}
            testId={testId ? `${testId}-reset` : undefined}
            onClick={() => onChange(defaultValue)}
            disabled={field.isDefault}
          />
        )}
      </span>
    </div>
  )
}
