import type { ButtonHTMLAttributes, ReactNode } from 'react'

type Variant = 'primary' | 'text' | 'add' | 'danger'

const OUTLINED = 'rounded-full border border-outline px-[18px] disabled:border-border'

const VARIANTS: Record<Variant, string> = {
  primary: `${OUTLINED} text-fg enabled:hover:border-fg-subtle`,
  text: 'rounded-md text-fg-subtle enabled:hover:text-fg',
  add: 'rounded-md font-medium text-primary-ink enabled:hover:text-fg',
  danger: 'rounded-md text-danger-ink enabled:hover:text-fg',
}
const DANGER_OUTLINED = `${OUTLINED} text-danger-ink enabled:hover:border-fg-subtle`

/**
 * DESIGN.md: only `primary` has an outline, one per screen or popup; the others are text alone, so a row of them needs a
 * gap of 22 px or more. As wide as its words, always. The invisible `after` edge keeps 44 px for a thumb.
 */
export function Button({
  variant = 'primary',
  outlined = false,
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant
  /** Gives `danger` the outline: as the button of a question. */
  outlined?: boolean
}) {
  return (
    <button
      className={`relative inline-flex h-10 w-fit shrink-0 items-center justify-center text-sm whitespace-nowrap transition-colors after:absolute after:inset-x-0 after:-inset-y-1 disabled:cursor-not-allowed disabled:text-fg-subtle sm:h-9 ${outlined && variant === 'danger' ? DANGER_OUTLINED : VARIANTS[variant]} ${className}`}
      {...props}
    />
  )
}

/** A 44 px square button with an icon only: it always needs a label. */
export function IconButton({
  label,
  children,
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { label: string; children: ReactNode }) {
  return (
    <button
      aria-label={label}
      title={label}
      className={`inline-flex size-11 shrink-0 items-center justify-center rounded-lg text-fg-subtle transition-colors enabled:hover:text-fg disabled:cursor-not-allowed disabled:opacity-40 ${className}`}
      {...props}
    >
      {children}
    </button>
  )
}
