import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { ChevronRightIcon, LeavesAppIcon } from './icons'

/** The rows of a list to manage, with a thin line above each (DESIGN.md). */
export function List({ label, children }: { label?: string; children: ReactNode }) {
  return (
    <ul aria-label={label} className="flex flex-col divide-y divide-border border-t border-border">
      {children}
    </ul>
  )
}

/**
 * One row of a `List`: tapping its text opens it; a control such as a `Switch` sits beside it. Without a control, an
 * arrow says that it opens.
 */
export function ListRow({
  title,
  detail,
  value,
  muted = false,
  disabled,
  to,
  href,
  onSelect,
  trailing,
  arrow = !trailing,
}: {
  title: ReactNode
  detail?: string
  /** What it is set to now, at the right. */
  value?: ReactNode
  /** For an item that is off: it stays in place, quieter. */
  muted?: boolean
  disabled?: boolean
  /** It leads to a page, */
  to?: string
  /** to another website, in a new tab, */
  href?: string
  /** or opens something here. */
  onSelect?: () => void
  trailing?: ReactNode
  /** Whether an arrow says that it opens. */
  arrow?: boolean
}) {
  const Arrow = href ? LeavesAppIcon : ChevronRightIcon
  const content = (
    <>
      <span className="flex min-w-0 flex-1 flex-col">
        <span
          // Only text is cut off: a label may glow past its edges.
          className={`${typeof title === 'string' ? 'truncate' : 'py-0.5'} text-[15px] ${muted ? 'text-fg-subtle' : ''}`}
        >
          {title}
        </span>
        {detail && <span className="text-[13px] text-fg-subtle">{detail}</span>}
      </span>
      {value && <span className="shrink-0 text-sm text-fg-subtle">{value}</span>}
      {arrow && <Arrow size={14} className="shrink-0 text-fg-subtle" />}
    </>
  )
  const area =
    'flex min-h-11 min-w-0 flex-1 items-center gap-3 rounded-lg text-left transition-colors -mx-2 px-2 hover:bg-surface-2'
  return (
    <li className={`flex items-center gap-4 ${detail || trailing ? 'py-1.5' : ''}`}>
      {to ? (
        <Link to={to} className={area}>
          {content}
        </Link>
      ) : href ? (
        <a href={href} target="_blank" rel="noreferrer" className={area}>
          {content}
        </a>
      ) : (
        <button
          type="button"
          disabled={disabled}
          onClick={onSelect}
          className={`${area} disabled:cursor-not-allowed disabled:hover:bg-transparent`}
        >
          {content}
        </button>
      )}
      {trailing}
    </li>
  )
}
