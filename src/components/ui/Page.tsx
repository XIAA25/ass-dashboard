import type { ReactNode } from 'react'
import { Link } from 'react-router'

type Width = 'form' | 'list' | 'board' | 'wide'

const WIDTHS: Record<Width, string> = {
  form: 'w-[560px]',
  list: 'w-[640px]',
  board: 'w-[800px]',
  wide: 'w-[840px]',
}

/** The frame of a page (DESIGN.md, Layout): one centred column, with its title, one detail and its action on top. */
export function Page({
  title,
  detail,
  back,
  action,
  width = 'list',
  children,
}: {
  /** A text, or its `TitleTabs`. Not on the board: there, the player's status is the title. */
  title?: ReactNode
  /** At the right of the title: the balance, the time left. */
  detail?: ReactNode
  /** The page this one belongs to. */
  back?: { to: string; label: string }
  /** What the page adds, at the right of the title. */
  action?: ReactNode
  width?: Width
  children?: ReactNode
}) {
  return (
    <div className={`flex max-w-full flex-col ${WIDTHS[width]}`}>
      {back && (
        <Link
          to={back.to}
          className="-mt-3 inline-flex h-11 items-center self-start text-sm text-fg-subtle hover:text-fg"
        >
          <span aria-hidden="true">‹&nbsp;&nbsp;</span>
          {back.label}
        </Link>
      )}
      {title && (
        <div className="mb-5 flex min-h-11 items-center gap-x-5 sm:mb-6">
          <div className="min-w-0 flex-1">
            {typeof title === 'string' ? <h1 className={TITLE}>{title}</h1> : title}
          </div>
          {detail && <div className="shrink-0 text-sm text-fg-subtle tabular-nums">{detail}</div>}
          {action}
        </div>
      )}
      <div className="flex flex-col gap-9 sm:gap-13">{children}</div>
    </div>
  )
}

const TITLE = 'text-2xl tracking-[-0.025em] wrap-break-word'

/** Two views of one page that are its title (DESIGN.md). Links, so each has its own address and "back" works. */
export function TitleTabs({
  label,
  tabs,
}: {
  label: string
  tabs: { to: string; label: string; current: boolean }[]
}) {
  return (
    <nav aria-label={label} className="flex gap-5">
      {tabs.map((tab) => {
        const link = (
          <Link
            to={tab.to}
            aria-current={tab.current ? 'page' : undefined}
            className={`inline-flex h-11 items-center text-2xl font-medium tracking-[-0.025em] whitespace-nowrap transition-colors ${
              tab.current ? 'text-fg' : 'text-fg-subtle hover:text-fg'
            }`}
          >
            {tab.label}
          </Link>
        )
        return tab.current ? <h1 key={tab.to}>{link}</h1> : <span key={tab.to}>{link}</span>
      })}
    </nav>
  )
}
