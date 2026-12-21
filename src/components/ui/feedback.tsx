import type { ReactNode } from 'react'

/** A failure, worded for the user (see toUserMessage). */
export function ErrorMessage({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="rounded-xl bg-danger-soft px-3 py-2.5 text-[13px] font-medium text-danger-ink">
      {children}
    </p>
  )
}

/** A full-width notice: queues closed (info) or paused (warning). */
export function Banner({ tone, children }: { tone: 'info' | 'warning'; children: ReactNode }) {
  return (
    <p
      role="status"
      className={`rounded-2xl border px-4 py-3 text-[15px] font-medium ${
        tone === 'warning'
          ? 'border-transparent bg-warning-soft text-fg'
          : 'border-border bg-surface text-fg-muted'
      }`}
    >
      {children}
    </p>
  )
}

export function Spinner({ label = 'Loading…' }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-3 p-10 text-fg-subtle" role="status">
      <span className="size-5 animate-spin rounded-full border-2 border-border-strong border-t-primary" />
      <span className="text-[13px]">{label}</span>
    </div>
  )
}
