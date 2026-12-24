import type { ReactNode } from 'react'
import { Link } from 'react-router'

/** A link that stands on its own, as quiet as a `text` button. */
export function QuietLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link
      to={to}
      className="inline-flex h-11 items-center rounded-md text-sm text-fg-subtle transition-colors hover:text-fg"
    >
      {children}
    </Link>
  )
}
