import type { ReactNode } from 'react'

const ROW =
  'flex min-h-[52px] min-w-0 flex-1 items-center gap-4 text-left text-[15px] transition-colors -mx-2 px-2 rounded-lg'

/** The answers of a question on a page, such as a vote: rows with a thin line above each (DESIGN.md, Dinner). */
export function AnswerList({ label, children }: { label: string; children: ReactNode }) {
  return (
    <ul aria-label={label} className="flex flex-col divide-y divide-border border-t border-border">
      {children}
    </ul>
  )
}

/** One of several answers; a chosen one is a little bolder, with its `mark` at the right ("1st"). */
export function AnswerRow({
  children,
  mark,
  chosen,
  disabled,
  onToggle,
  trailing,
}: {
  children: ReactNode
  mark?: string
  chosen: boolean
  disabled?: boolean
  onToggle: () => void
  /** Beside the row, not part of tapping it: a link. */
  trailing?: ReactNode
}) {
  return (
    <li className="flex items-center gap-5">
      <button
        type="button"
        aria-pressed={chosen}
        disabled={disabled}
        onClick={onToggle}
        className={`${ROW} enabled:hover:bg-surface-2 disabled:cursor-not-allowed disabled:text-fg-subtle ${chosen ? 'font-medium' : ''}`}
      >
        <span className="min-w-0 flex-1 wrap-break-word">{children}</span>
        {mark && <span className="shrink-0 text-sm font-medium text-primary-ink">{mark}</span>}
      </button>
      {trailing}
    </li>
  )
}

/** The one answer of a few: the device's own radio button, so the arrow keys work. */
export function RadioRow({
  children,
  name,
  checked,
  onSelect,
  trailing,
}: {
  children: ReactNode
  /** The same for every row of one question. */
  name: string
  checked: boolean
  onSelect: () => void
  trailing?: ReactNode
}) {
  return (
    <li className="flex items-center gap-5">
      <label className={`${ROW} cursor-pointer hover:bg-surface-2 ${checked ? 'font-medium' : ''}`}>
        <span className="min-w-0 flex-1 wrap-break-word">{children}</span>
        <input
          type="radio"
          name={name}
          checked={checked}
          onChange={onSelect}
          className="size-4 shrink-0 accent-primary"
        />
      </label>
      {trailing}
    </li>
  )
}
