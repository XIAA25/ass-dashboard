import type { ReactNode } from 'react'
import { CheckIcon } from './icons'

/**
 * How far something is (DESIGN.md): a thin ring, never a bar. A full one has a check mark, unless a number stands in it.
 * Decorative: the numbers are always written beside it or in it.
 */
export function ProgressRing({
  fraction,
  size = 32,
  children,
}: {
  /** From 0 to 1. */
  fraction: number
  size?: number
  /** What stands in the middle of a large one. */
  children?: ReactNode
}) {
  const stroke = size > 50 ? 4 : 2.5
  const radius = (size - stroke) / 2
  const circumference = 2 * Math.PI * radius
  const done = Math.min(1, Math.max(0, fraction))
  const circle = { cx: size / 2, cy: size / 2, r: radius, fill: 'none', strokeWidth: stroke }
  return (
    <span
      className="relative inline-flex shrink-0 items-center justify-center text-secondary-ink"
      style={{ width: size, height: size }}
    >
      <svg
        aria-hidden="true"
        viewBox={`0 0 ${size} ${size}`}
        className="absolute inset-0 size-full -rotate-90"
      >
        <circle {...circle} className="stroke-border" />
        {/* Nothing at 0: a round end would still show a dot. */}
        {done > 0 && (
          <circle
            {...circle}
            className="stroke-secondary-ink"
            strokeLinecap="round"
            strokeDasharray={`${done * circumference} ${circumference}`}
          />
        )}
      </svg>
      {children ? <span className="relative">{children}</span> : done === 1 && <CheckIcon size={14} />}
    </span>
  )
}
