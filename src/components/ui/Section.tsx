import type { HTMLAttributes } from 'react'

/** One part of a page (DESIGN.md): a thin line above it sets it apart, never a box around it. */
export function Section({ className = '', ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={`border-t border-border pt-5 ${className}`} {...props} />
}
