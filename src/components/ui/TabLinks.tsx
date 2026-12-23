import { Link } from 'react-router'

const TRACK = 'flex gap-1 rounded-xl bg-surface-2 p-1'

function tabStyle(current: boolean): string {
  return `inline-flex h-11 flex-1 items-center justify-center rounded-lg text-sm font-semibold transition-colors ${
    current ? 'bg-surface text-fg' : 'text-fg-muted hover:text-fg'
  }`
}

/** The views of one page (DESIGN.md). Links, not buttons: each view has its own address, so "back" works. */
export function TabLinks({
  label,
  tabs,
}: {
  /** What the views are about: the accessible name. */
  label: string
  tabs: { to: string; label: string; current: boolean }[]
}) {
  return (
    <nav aria-label={label} className={TRACK}>
      {tabs.map((tab) => (
        <Link
          key={tab.to}
          to={tab.to}
          aria-current={tab.current ? 'page' : undefined}
          className={tabStyle(tab.current)}
        >
          {tab.label}
        </Link>
      ))}
    </nav>
  )
}

/** The same inside a sheet, which has no address of its own. */
export function TabButtons<Value extends string>({
  label,
  tabs,
  current,
  onChange,
}: {
  label: string
  tabs: { value: Value; label: string }[]
  current: Value
  onChange: (value: Value) => void
}) {
  return (
    <div role="group" aria-label={label} className={TRACK}>
      {tabs.map((tab) => (
        <button
          key={tab.value}
          type="button"
          aria-pressed={tab.value === current}
          onClick={() => onChange(tab.value)}
          className={tabStyle(tab.value === current)}
        >
          {tab.label}
        </button>
      ))}
    </div>
  )
}
