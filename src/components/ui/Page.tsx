import type { ReactNode } from 'react'
import { Link } from 'react-router'

type Width = 'form' | 'list' | 'wide'

const WIDTHS: Record<Width, string> = {
  form: 'max-w-[560px]',
  list: 'max-w-[680px]',
  wide: 'max-w-[880px]',
}

/** The frame of a page (DESIGN.md, Layout): one centred column, with its title, one line and its action on top. */
export function Page({
  title,
  detail,
  back,
  action,
  width = 'list',
  children,
}: {
  title: string
  /** One line under the title: what the page is for, or the player's balance. */
  detail?: ReactNode
  /** The page this one belongs to. */
  back?: { to: string; label: string }
  /** What the page adds or opens, at the right of the title. */
  action?: ReactNode
  width?: Width
  children?: ReactNode
}) {
  return (
    <div className={`mx-auto flex w-full flex-col gap-6 ${WIDTHS[width]}`}>
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1">
        <div className="flex min-w-0 flex-col gap-1">
          {back && (
            <Link to={back.to} className="text-sm text-fg-subtle hover:text-fg">
              {back.label}
            </Link>
          )}
          <h1 className="text-2xl">{title}</h1>
          {detail && <div className="text-sm text-fg-subtle">{detail}</div>}
        </div>
        {action && <div className="flex flex-wrap items-center gap-x-6">{action}</div>}
      </div>
      {children}
    </div>
  )
}
