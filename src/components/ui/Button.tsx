import type { ButtonHTMLAttributes, ReactNode } from 'react'

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger'

const VARIANTS: Record<Variant, string> = {
  primary: 'rounded-lg bg-primary px-4 text-on-primary enabled:hover:bg-primary-hover',
  secondary: 'rounded-md text-primary-ink enabled:hover:text-fg',
  ghost: 'rounded-md text-fg-subtle enabled:hover:text-fg',
  danger: 'rounded-md text-danger-ink enabled:hover:text-fg',
}

/**
 * DESIGN.md: slim, and only `primary` is solid, one per screen or sheet. The others are text alone: a row of them needs
 * `gap-6`, because nothing else sets them apart. The invisible `after` edge adds 4 px above and below, so a thumb still
 * has at least 44 px. On a phone a stacked button is as wide as its container, from `sm` as wide as its text.
 */
export function Button({
  variant = 'primary',
  wide = false,
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant
  /** As wide as its container on a computer too: for a centred screen, such as the login. */
  wide?: boolean
}) {
  return (
    <button
      className={`relative inline-flex h-10 items-center justify-center gap-2 text-sm font-medium transition-colors after:absolute after:inset-x-0 after:-inset-y-1 disabled:cursor-not-allowed disabled:opacity-50 sm:h-9 ${wide ? '' : 'sm:w-fit'} ${VARIANTS[variant]} ${className}`}
      {...props}
    />
  )
}

/** A square button with an icon only: it always needs an `aria-label`. */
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
      className={`inline-flex size-11 items-center justify-center rounded-lg text-fg-subtle transition-colors enabled:hover:text-fg disabled:cursor-not-allowed disabled:opacity-40 ${className}`}
      {...props}
    >
      {children}
    </button>
  )
}
