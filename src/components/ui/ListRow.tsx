import type { ReactNode } from 'react'

/**
 * One item of a managed list (DESIGN.md): tapping the text opens it; a control such as a `Switch` sits beside it.
 * Goes inside a `ul` or `ol`.
 */
export function ListRow({
  title,
  detail,
  muted = false,
  disabled,
  onSelect,
  trailing,
}: {
  title: string
  detail: string
  /** For an item that is off: it stays in place, quieter. */
  muted?: boolean
  disabled?: boolean
  onSelect: () => void
  trailing?: ReactNode
}) {
  return (
    <li className="flex items-center gap-2 py-1">
      <button
        type="button"
        disabled={disabled}
        onClick={onSelect}
        className="flex min-h-14 min-w-0 flex-1 flex-col justify-center rounded-xl px-2 text-left transition-colors enabled:hover:bg-surface-2 disabled:cursor-not-allowed"
      >
        <span className={`w-full truncate text-[15px] font-semibold ${muted ? 'text-fg-subtle' : 'text-fg'}`}>
          {title}
        </span>
        <span className="w-full text-[13px] text-fg-subtle">{detail}</span>
      </button>
      {trailing}
    </li>
  )
}
