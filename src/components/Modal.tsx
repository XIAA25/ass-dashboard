import { useEffect, useRef, type ReactNode } from 'react'

/**
 * A dialog over the page. The first button inside gets the focus, so a phone user can act at once and a
 * keyboard user does not start behind the dialog.
 */
export function Modal({
  title,
  children,
  labelledBy = 'modal-title',
}: {
  title: ReactNode
  children: ReactNode
  labelledBy?: string
}) {
  const panel = useRef<HTMLDivElement>(null)
  useEffect(() => {
    panel.current?.querySelector<HTMLButtonElement>('button')?.focus()
  }, [])
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/60 p-4">
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl"
      >
        <h2 id={labelledBy} className="mb-3 text-lg font-semibold">
          {title}
        </h2>
        {children}
      </div>
    </div>
  )
}
