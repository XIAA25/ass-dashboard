import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode } from 'react'

/*
  The few building blocks every screen uses. Brand-coloured parts use the theme tokens only (see index.css), so
  they follow the arcade's colour.
*/

type ButtonVariant = 'primary' | 'secondary' | 'danger'

const BUTTON_VARIANTS: Record<ButtonVariant, string> = {
  primary: 'bg-brand text-on-brand hover:bg-brand-strong',
  secondary: 'border border-zinc-300 bg-white text-zinc-900 hover:bg-zinc-100',
  danger: 'border border-red-300 bg-white text-red-700 hover:bg-red-50',
}

export function Button({
  variant = 'primary',
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant }) {
  return (
    <button
      className={`inline-flex items-center justify-center rounded-lg px-4 py-2 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-50 ${BUTTON_VARIANTS[variant]} ${className}`}
      {...props}
    />
  )
}

export function TextField({
  label,
  id,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { label: string; id: string }) {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-sm font-medium text-zinc-700">
        {label}
      </label>
      <input
        id={id}
        className="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-base outline-none focus:border-brand focus:ring-2 focus:ring-brand-muted"
        {...props}
      />
    </div>
  )
}

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div className={`rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm ${className}`}>{children}</div>
  )
}

/** A failure, worded for the user (see toUserMessage). */
export function ErrorMessage({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
      {children}
    </p>
  )
}

export function Spinner({ label = 'Loading…' }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-3 p-8 text-zinc-500" role="status">
      <span className="size-5 animate-spin rounded-full border-2 border-zinc-300 border-t-brand" />
      <span className="text-sm">{label}</span>
    </div>
  )
}

/** The arcade's logo and name, as shown in the header and on the login screen. */
export function BrandMark({
  name,
  logoUrl,
  size = 'md',
}: {
  name: string
  logoUrl: string | null
  size?: 'md' | 'lg'
}) {
  const logoSize = size === 'lg' ? 'h-16 max-w-48' : 'h-8 max-w-32'
  return (
    <span className="flex items-center gap-3">
      {logoUrl && <img src={logoUrl} alt="" className={`${logoSize} object-contain`} />}
      <span className={size === 'lg' ? 'text-2xl font-bold' : 'text-lg font-bold'}>{name}</span>
    </span>
  )
}
