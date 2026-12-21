import type { HTMLAttributes } from 'react'

/** A surface with a border. Content is a vertical stack. */
export function Card({ className = '', ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={`rounded-2xl border border-border bg-surface p-4 sm:p-[18px] ${className}`} {...props} />
  )
}
