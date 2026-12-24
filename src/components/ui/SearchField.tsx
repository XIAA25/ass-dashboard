import type { InputHTMLAttributes } from 'react'

/**
 * Searches the list below it (DESIGN.md): quiet, with a line only while someone types in it. Not `type="search"`: there
 * the browser takes the first Escape to empty the field, instead of closing the popup it is in.
 */
export function SearchField({
  label,
  onChange,
  ...props
}: Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'onChange'> & {
  /** What is searched: the accessible name. */
  label: string
  value: string
  onChange: (value: string) => void
}) {
  return (
    <input
      type="text"
      role="searchbox"
      enterKeyHint="search"
      aria-label={label}
      autoComplete="off"
      onChange={(event) => onChange(event.target.value)}
      className="h-11 w-full min-w-0 appearance-none rounded-none border-0 bg-transparent p-0 text-base outline-none placeholder:text-fg-subtle focus:shadow-[0_1px_0_var(--brand-secondary)] sm:text-[15px]"
      {...props}
    />
  )
}
