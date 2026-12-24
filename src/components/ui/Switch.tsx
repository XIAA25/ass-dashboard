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
        className={`flex h-[18px] w-8 items-center rounded-full transition-colors ${
          checked ? 'bg-primary' : 'bg-border-strong'
        }`}
      >
        <span
          className={`size-3.5 rounded-full bg-white shadow-sm transition-transform ${
            checked ? 'translate-x-4' : 'translate-x-0.5'
          }`}
        />
      </span>
    </button>
  )
}
