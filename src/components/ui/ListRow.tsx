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
  title: ReactNode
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
        <span
          // Only text is cut off: a label may glow past its edges.
          className={`w-full ${typeof title === 'string' ? 'truncate' : 'py-0.5'} text-[15px] font-semibold ${muted ? 'text-fg-subtle' : 'text-fg'}`}
        >
          {title}
        </span>
        <span className="w-full text-[13px] text-fg-subtle">{detail}</span>
      </button>
      {trailing}
    </li>
  )
}
