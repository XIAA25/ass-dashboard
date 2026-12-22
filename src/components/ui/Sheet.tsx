import { useEffect, useId, useRef, type ReactNode } from 'react'
import { CloseIcon } from './icons'
import { IconButton } from './Button'

// The sheets open now, the last one on top.
const openSheets: string[] = []

/**
 * A bottom sheet on phones, a centred dialog from `sm` up (DESIGN.md). Escape (for the top sheet only) and the
 * backdrop close it when it has `onClose`; without it (the "your turn" sheet) it stays until the player acts. The
 * first button gets the focus, so a keyboard user does not start behind it.
 */
export function Sheet({
  title,
  subtitle,
  onClose,
  children,
  footer,
  label,
}: {
  title: ReactNode
  subtitle?: ReactNode
  onClose?: () => void
  children?: ReactNode
  footer?: ReactNode
  /** The dialog's accessible name, when the title alone is not it. */
  label?: string
}) {
  const panel = useRef<HTMLDivElement>(null)
  const titleId = useId()

  useEffect(() => {
    panel.current?.querySelector<HTMLElement>('button:not([data-sheet-close]), a[href], input')?.focus()
  }, [])

  useEffect(() => {
    openSheets.push(titleId)
    return () => {
      openSheets.splice(openSheets.indexOf(titleId), 1)
    }
  }, [titleId])

  useEffect(() => {
    if (!onClose) return
    const close = (event: KeyboardEvent) => {
      // The top sheet can be gone before the listener of the one below runs, so the key is also marked as used.
      if (event.key !== 'Escape' || event.defaultPrevented || openSheets.at(-1) !== titleId) return
      event.preventDefault()
      onClose()
    }
    window.addEventListener('keydown', close)
    return () => window.removeEventListener('keydown', close)
  }, [onClose, titleId])

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6">
      <div aria-hidden="true" className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={label ? undefined : titleId}
        aria-label={label}
        className="relative flex max-h-[92dvh] w-full flex-col rounded-t-3xl border border-border bg-surface shadow-float sm:max-w-md sm:rounded-3xl"
      >
        <span aria-hidden="true" className="mx-auto mt-3 h-1 w-10 rounded-full bg-border-strong sm:hidden" />
        <div className="flex items-start gap-3 px-5 pt-4 pb-2 sm:pt-5">
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <h2 id={titleId} className="text-[22px] leading-tight font-bold">
              {title}
            </h2>
            {subtitle && <p className="text-[13px] text-fg-subtle">{subtitle}</p>}
          </div>
          {onClose && (
            <IconButton label="Close" onClick={onClose} data-sheet-close className="-mt-1 -mr-2">
              <CloseIcon size={18} />
            </IconButton>
          )}
        </div>
        {children && <div className="flex-1 overflow-y-auto px-5 py-2">{children}</div>}
        {footer && <div className="flex flex-col gap-2 px-5 pt-3 pb-6 sm:pb-5">{footer}</div>}
      </div>
    </div>
  )
}
