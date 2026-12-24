import { useLayoutEffect, useRef } from 'react'
import { Link } from 'react-router'

const TRACK = 'flex gap-5 overflow-x-auto [scrollbar-width:none]'

function tabStyle(current: boolean): string {
  return `inline-flex h-11 shrink-0 items-center text-sm transition-colors ${
    current ? 'text-fg' : 'text-fg-subtle hover:text-fg'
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
  const track = useRef<HTMLElement>(null)
  const current = tabs.find((tab) => tab.current)?.to

  // On a phone the current tab can be past the edge. Only the tabs scroll, never the page.
  useLayoutEffect(() => {
    const tab = track.current?.querySelector<HTMLElement>('[aria-current]')
    if (!track.current || !tab) return
    const middle = tab.offsetLeft - track.current.offsetLeft + tab.offsetWidth / 2
    track.current.scrollLeft = middle - track.current.clientWidth / 2
  }, [current])

  return (
    // Up to the edge of a phone: a word that is cut off there says that there is more.
    <nav ref={track} aria-label={label} className={`${TRACK} -mr-5 pr-5 sm:mr-0 sm:pr-0`}>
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

/** The same inside a popup, which has no address of its own. */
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
