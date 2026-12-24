import type { InputHTMLAttributes, SelectHTMLAttributes, TextareaHTMLAttributes } from 'react'
import { ChevronDownIcon } from './icons'

/** A line under the value, no box: 16 px text, or iPhones zoom in on it. */
const CONTROL =
  'h-10 w-full rounded-none border-0 border-b border-border-strong bg-transparent px-0 text-base sm:text-[15px] text-fg outline-none transition-colors placeholder:text-fg-subtle focus:border-secondary focus:shadow-[0_1px_0_var(--brand-secondary)] disabled:cursor-not-allowed disabled:border-border disabled:text-fg-subtle'

export function TextField({
  label,
  id,
  hint,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { label: string; id: string; hint?: string }) {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-[13px] text-fg-subtle">
        {label}
      </label>
      <input id={id} className={CONTROL} {...props} />
      {hint && <p className="text-[13px] text-fg-subtle">{hint}</p>}
    </div>
  )
}

/** A few lines of text. */
export function TextArea({
  label,
  id,
  hint,
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement> & { label: string; id: string; hint?: string }) {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-[13px] text-fg-subtle">
        {label}
      </label>
      <textarea id={id} rows={3} className={`${CONTROL} h-auto py-2.5`} {...props} />
      {hint && <p className="text-[13px] text-fg-subtle">{hint}</p>}
    </div>
  )
}

/** A choice from a short fixed list: the device's own picker, which works best on a phone. */
export function SelectField({
  label,
  id,
  hint,
  options,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement> & {
  label: string
  id: string
  hint?: string
  options: { value: string; label: string }[]
}) {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-[13px] text-fg-subtle">
        {label}
      </label>
      <div className="relative">
        <select id={id} className={`${CONTROL} appearance-none pr-6`} {...props}>
          {options.map((option) => (
            // The list itself is the browser's: it needs colours that fit the theme.
            <option key={option.value} value={option.value} className="bg-surface text-fg">
              {option.label}
            </option>
          ))}
        </select>
        <ChevronDownIcon
          size={13}
          className="pointer-events-none absolute top-1/2 right-0.5 -translate-y-1/2 text-fg-subtle"
        />
      </div>
      {hint && <p className="text-[13px] text-fg-subtle">{hint}</p>}
    </div>
  )
}

/** A whole number: what it is at the left, the value and its unit at the right. A string, so it can be emptied. */
export function NumberField({
  label,
  id,
  unit,
  hint,
  explanation,
  ...props
}: Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> & {
  label: string
  id: string
  unit: string
  /** The range, in as few words as possible. */
  hint: string
  /** Opens on demand: tapping the hint. */
  explanation?: string
}) {
  return (
    <div className="flex items-start justify-between gap-6">
      <div className="flex min-w-0 flex-col gap-0.5 pt-2.5">
        <label htmlFor={id} className="text-[15px]">
          {label}
        </label>
        {explanation ? (
          <details className="group text-[13px] text-fg-subtle">
            {/* As high as a thumb needs, without making the row higher. */}
            <summary className="relative inline-flex cursor-pointer items-center gap-1 rounded-sm after:absolute after:-inset-x-2 after:-inset-y-3 hover:text-fg">
              {hint}
              <ChevronDownIcon size={11} className="group-open:rotate-180" />
            </summary>
            <p className="mt-1.5 leading-normal">{explanation}</p>
          </details>
        ) : (
          <p className="text-[13px] text-fg-subtle">{hint}</p>
        )}
      </div>
      <div className="flex shrink-0 items-center gap-3">
        <div className="w-20">
          <input
            id={id}
            type="number"
            inputMode="numeric"
            step={1}
            className={`${CONTROL} bare-number text-right tabular-nums`}
            {...props}
          />
        </div>
        <span className="min-w-14 text-sm text-fg-subtle sm:min-w-22">{unit}</span>
      </div>
    </div>
  )
}

/** A percentage in a row that already says of what: only the number, so it needs a `label` for screen readers. */
export function PercentField({ label, ...props }: InputHTMLAttributes<HTMLInputElement> & { label: string }) {
  return (
    <div className="flex shrink-0 items-center gap-3">
      <div className="w-15">
        <input
          type="text"
          inputMode="decimal"
          autoComplete="off"
          aria-label={label}
          className={`${CONTROL} text-right tabular-nums aria-invalid:border-danger-ink`}
          {...props}
        />
      </div>
      <span className="text-sm text-fg-subtle">%</span>
    </div>
  )
}

/** A colour picker with its #rrggbb value beside it, editable either way. */
export function ColorField({
  label,
  id,
  value,
  onChange,
  hint,
}: {
  label: string
  id: string
  value: string
  onChange: (value: string) => void
  hint?: string
}) {
  const valid = /^#[0-9a-fA-F]{6}$/.test(value)
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-[13px] text-fg-subtle">
        {label}
      </label>
      <div className="flex items-center gap-2">
        <input
          id={id}
          type="color"
          value={valid ? value : '#000000'}
          onChange={(event) => onChange(event.target.value)}
          className="-ml-2 size-11 shrink-0 border-0 bg-transparent p-2"
        />
        <div className="w-28">
          <input
            aria-label={`${label} as #rrggbb`}
            value={value}
            onChange={(event) => onChange(event.target.value.trim())}
            className={CONTROL}
          />
        </div>
      </div>
      {!valid ? (
        <p className="text-[13px] text-danger-ink">Write it as #rrggbb, for example #f97316.</p>
      ) : (
        hint && <p className="text-[13px] text-fg-subtle">{hint}</p>
      )}
    </div>
  )
}
