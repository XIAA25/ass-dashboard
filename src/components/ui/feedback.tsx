import type { ReactNode } from 'react'
import { IconButton } from './Button'
import { ChevronRightIcon, CloseIcon } from './icons'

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

/** Good news on one line, until it is opened or closed. What it is about opens in a popup. */
export function Notice({
  title,
  detail,
  closing,
  onOpen,
  onClose,
}: {
  title: string
  detail?: string
  closing: boolean
  onOpen: () => void
  onClose: () => void
}) {
  return (
    <section aria-label={title} aria-live="polite" className="flex h-11 items-center">
      <button
        type="button"
        onClick={onOpen}
        className="flex h-full min-w-0 flex-1 items-center gap-1 text-left text-sm text-secondary-ink"
      >
        <span className="truncate">{title}</span>
        <ChevronRightIcon size={14} className="shrink-0" />
      </button>
      {detail && <span className="ml-3 text-sm whitespace-nowrap text-fg-subtle">{detail}</span>}
      <IconButton label="Close" disabled={closing} onClick={onClose} className="-mr-3.5">
        <CloseIcon size={14} />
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
