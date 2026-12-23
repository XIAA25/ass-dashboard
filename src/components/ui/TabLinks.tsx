import { Link } from 'react-router'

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
    <nav aria-label={label} className="flex gap-1 rounded-xl bg-surface-2 p-1">
      {tabs.map((tab) => (
        <Link
          key={tab.to}
          to={tab.to}
          aria-current={tab.current ? 'page' : undefined}
          className={`inline-flex h-11 flex-1 items-center justify-center rounded-lg text-sm font-semibold transition-colors ${
            tab.current ? 'bg-surface text-fg' : 'text-fg-muted hover:text-fg'
          }`}
        >
          {tab.label}
        </Link>
      ))}
    </nav>
  )
}
