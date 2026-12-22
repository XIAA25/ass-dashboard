import type { InputHTMLAttributes, SelectHTMLAttributes, TextareaHTMLAttributes } from 'react'

const CONTROL =
  'h-11 rounded-xl border border-border-strong bg-surface px-3 text-base text-fg outline-none transition-colors placeholder:text-fg-subtle focus:border-secondary focus:ring-2 focus:ring-secondary-soft disabled:cursor-not-allowed disabled:border-border disabled:bg-surface-2 disabled:text-fg-subtle'

export function TextField({
  label,
  id,
  hint,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { label: string; id: string; hint?: string }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-[13px] font-semibold text-fg-muted">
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
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-[13px] font-semibold text-fg-muted">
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
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-[13px] font-semibold text-fg-muted">
        {label}
      </label>
      <select id={id} className={CONTROL} {...props}>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      {hint && <p className="text-[13px] text-fg-subtle">{hint}</p>}
    </div>
  )
}

/** A whole number with its unit after the control. The value stays a string so the field can be emptied. */
export function NumberField({
  label,
  id,
  unit,
  hint,
  ...props
}: Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> & {
  label: string
  id: string
  unit: string
  hint?: string
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-[13px] font-semibold text-fg-muted">
        {label}
      </label>
      <div className="flex items-center gap-3">
        <input id={id} type="number" inputMode="numeric" step={1} className={`${CONTROL} w-28`} {...props} />
        <span className="text-[15px] text-fg-muted">{unit}</span>
      </div>
      {hint && <p className="text-[13px] text-fg-subtle">{hint}</p>}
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
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-[13px] font-semibold text-fg-muted">
        {label}
      </label>
      <div className="flex items-center gap-3">
        <input
          id={id}
          type="color"
          value={valid ? value : '#000000'}
          onChange={(event) => onChange(event.target.value)}
          className="h-11 w-14 shrink-0 rounded-xl border border-border-strong bg-surface p-1"
        />
        <input
          aria-label={`${label} as #rrggbb`}
          value={value}
          onChange={(event) => onChange(event.target.value.trim())}
          className={`${CONTROL} w-32 font-mono text-sm`}
        />
      </div>
      {!valid ? (
        <p className="text-[13px] text-danger-ink">Write it as #rrggbb, for example #f97316.</p>
      ) : (
        hint && <p className="text-[13px] text-fg-subtle">{hint}</p>
      )}
    </div>
  )
}
