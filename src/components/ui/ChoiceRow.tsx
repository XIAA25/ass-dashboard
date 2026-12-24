import type { ReactNode } from 'react'
import { CheckIcon, ChevronRightIcon } from './icons'

/** One answer in a popup that is a choice (DESIGN.md, Popups): a row of at least 44 px, without lines. */
export function ChoiceRow({
  children,
  detail,
  checked,
  further = false,
  danger = false,
  disabled,
  onSelect,
}: {
  children: ReactNode
  /** A quiet second line. */
  detail?: string
  /** For a choice between values: the current one has a check mark. */
  checked?: boolean
  /** Whether it goes a step further: an arrow. */
  further?: boolean
  danger?: boolean
  disabled?: boolean
  onSelect: () => void
}) {
  return (
    <button
      type="button"
      aria-pressed={checked}
      disabled={disabled}
      onClick={onSelect}
      className={`-mx-2 flex min-h-11 w-[calc(100%+16px)] items-center gap-3 rounded-lg px-2 text-left text-[15px] transition-colors enabled:hover:bg-surface-2 disabled:cursor-not-allowed disabled:text-fg-subtle ${danger ? 'text-danger-ink' : ''}`}
    >
      <span className="flex min-w-0 flex-1 flex-col py-1">
        <span className="truncate">{children}</span>
        {detail && <span className="truncate text-[13px] text-fg-subtle">{detail}</span>}
      </span>
      {further && <ChevronRightIcon size={14} className="shrink-0 text-fg-subtle" />}
      {checked && <CheckIcon size={16} className="shrink-0" />}
    </button>
  )
}
