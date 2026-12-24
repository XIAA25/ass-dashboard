import type { ButtonHTMLAttributes, ReactNode } from 'react'

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger'
type Size = 'md' | 'lg'

const VARIANTS: Record<Variant, string> = {
  primary: 'rounded-lg bg-primary px-5 text-on-primary enabled:hover:bg-primary-hover',
  secondary: 'rounded-md text-primary-ink enabled:hover:text-fg',
  ghost: 'rounded-md text-fg-subtle enabled:hover:text-fg',
  danger: 'rounded-md text-danger-ink enabled:hover:text-fg',
}

const SIZES: Record<Size, string> = {
  md: 'h-11 text-sm',
  lg: 'h-12 text-[15px]',
}

/**
 * DESIGN.md: only `primary` is solid, one per screen or sheet. The others are text alone, still 44 px high to tap: a
 * row of them needs `gap-6`, because nothing else sets them apart.
 */
export function Button({
  variant = 'primary',
  size = 'md',
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: Size }) {
  return (
    <button
      className={`inline-flex items-center justify-center gap-2 font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${VARIANTS[variant]} ${SIZES[size]} ${className}`}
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
