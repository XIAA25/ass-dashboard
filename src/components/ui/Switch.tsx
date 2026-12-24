/** On or off, applied at once (DESIGN.md). The whole 44 px area reacts, not just the track. */
export function Switch({
  label,
  checked,
  disabled,
  onChange,
}: {
  /** What is switched on or off: the accessible name. */
  label: string
  checked: boolean
  disabled?: boolean
  onChange: (checked: boolean) => void
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-label={label}
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className="inline-flex h-11 w-11 shrink-0 items-center justify-end rounded-lg disabled:cursor-not-allowed disabled:opacity-50"
    >
      <span
        aria-hidden="true"
        className={`flex h-5 w-9 items-center rounded-full border transition-colors ${
          checked ? 'border-primary bg-primary' : 'border-fg-subtle bg-surface-2'
        }`}
      >
        <span
          className={`size-3.5 rounded-full transition-transform ${
            checked ? 'translate-x-[17px] bg-on-primary' : 'translate-x-[2px] bg-fg-subtle'
          }`}
        />
      </span>
    </button>
  )
}
