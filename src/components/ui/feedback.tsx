import type { ReactNode } from 'react'
import { IconButton } from './Button'
import { CloseIcon } from './icons'

/** A failure, worded for the user (see toUserMessage). */
export function ErrorMessage({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="rounded-lg bg-danger-soft px-3 py-2.5 text-sm text-danger-ink">
      {children}
    </p>
  )
}

/** One line above the content: quiet text (info), or tinted when something is held up (warning). */
export function Banner({ tone, children }: { tone: 'info' | 'warning'; children: ReactNode }) {
  return (
    <p
      role="status"
      className={`text-sm ${tone === 'warning' ? 'rounded-lg bg-warning-soft px-3 py-2.5 text-fg' : 'text-fg-muted'}`}
    >
      {children}
    </p>
  )
}

/** Good news that stays until it is closed. */
export function Notice({
  title,
  closing,
  onClose,
  children,
}: {
  title: string
  closing: boolean
  onClose: () => void
  children: ReactNode
}) {
  return (
    <section
      aria-label={title}
      aria-live="polite"
      className="flex items-start gap-2 rounded-lg bg-secondary-soft py-2 pr-2 pl-4"
    >
      <div className="flex min-w-0 flex-1 flex-col gap-2 py-2">
        <h2 className="text-[15px] font-medium text-secondary-ink">{title}</h2>
        {children}
      </div>
      <IconButton label="Close" disabled={closing} onClick={onClose}>
        <CloseIcon />
      </IconButton>
    </section>
  )
}

export function Spinner({ label = 'Loading…' }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-3 p-10 text-fg-subtle" role="status">
      <span className="size-5 animate-spin rounded-full border-2 border-border-strong border-t-fg-subtle" />
      <span className="text-[13px]">{label}</span>
    </div>
  )
}
