import { useEffect, useRef, useState, type ReactNode } from 'react'

/**
 * A small popover list under a header button (the theme and account menus). Closes on a choice, on Escape and on
 * a click outside.
 */
export function Menu({
  button,
  label,
  children,
}: {
  /** The trigger's content (an icon, an avatar). */
  button: ReactNode
  label: string
  children: (close: () => void) => ReactNode
}) {
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onClick = (event: MouseEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false)
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onClick)
    window.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onClick)
      window.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <div ref={root} className="relative">
      <button
        type="button"
        aria-label={label}
        title={label}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className="inline-flex h-10 min-w-10 items-center justify-center rounded-xl text-fg-muted transition-colors hover:bg-surface-2 hover:text-fg"
      >
        {button}
      </button>
      {open && (
        <div
          role="menu"
          aria-label={label}
          className="absolute right-0 z-40 mt-2 flex min-w-52 flex-col gap-0.5 rounded-2xl border border-border bg-surface p-1.5 shadow-float"
        >
          {children(() => setOpen(false))}
        </div>
      )}
    </div>
  )
}

export function MenuItem({
  children,
  onSelect,
  checked,
  icon,
}: {
  children: ReactNode
  onSelect: () => void
  /** Shown as a radio choice (the theme menu) when defined. */
  checked?: boolean
  icon?: ReactNode
}) {
  return (
    <button
      type="button"
      role={checked === undefined ? 'menuitem' : 'menuitemradio'}
      aria-checked={checked}
      onClick={onSelect}
      className={`flex h-11 items-center gap-3 rounded-xl px-3 text-left text-[15px] font-medium transition-colors hover:bg-surface-2 ${
        checked ? 'text-secondary-ink' : 'text-fg'
      }`}
    >
      {icon && <span className="text-fg-subtle">{icon}</span>}
      <span className="flex-1">{children}</span>
    </button>
  )
}
