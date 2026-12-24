import { Switch } from './Switch'

/** A `Switch` as a row of a form: what it does at the left, with what that means now under it. */
export function SwitchField({
  label,
  hint,
  checked,
  disabled,
  onChange,
}: {
  label: string
  hint: string
  checked: boolean
  disabled?: boolean
  onChange: (checked: boolean) => void
}) {
  return (
    <div className="flex items-center justify-between gap-5">
      <div className="flex min-w-0 flex-col gap-0.5">
        <span className="text-[15px]">{label}</span>
        <span className="text-[13px] text-fg-subtle">{hint}</span>
      </div>
      <Switch label={label} checked={checked} disabled={disabled} onChange={onChange} />
    </div>
  )
}
