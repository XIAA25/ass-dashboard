import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { Button, IconButton } from './Button'
import { CloseIcon } from './icons'

const FIRST_FOCUS =
  '[data-autofocus], input, textarea, select, button:not([data-popup-close], :disabled), a[href]'

/**
 * A bottom sheet on phones, a centred dialog from `sm` up (DESIGN.md, Popups). It is the browser's own modal `dialog`:
 * that keeps the focus inside, and gives Escape to the top popup only. Escape and the backdrop close it when it has
 * `onClose`; without it ("Your turn") it stays until the player acts.
 */
export function Popup({
  title,
  detail,
  label,
  onClose,
  cross = true,
  actions,
  children,
}: {
  title: ReactNode
  detail?: ReactNode
  /** The accessible name, when the title alone is not it. */
  label?: string
  onClose?: () => void
  /** A cross to close it. Not for a question: its quiet answer closes it. */
  cross?: boolean
  /** The outlined button, then the quiet ones. */
  actions?: ReactNode
  children?: ReactNode
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const pressedBackdrop = useRef(false)
  const [opener] = useState(() => document.activeElement)
  const titleId = useId()

  useLayoutEffect(() => {
    const element = dialog.current
    if (!element) return
    if (!element.open) element.showModal()
    const first =
      element.querySelector<HTMLElement>('[data-autofocus]') ??
      element.querySelector<HTMLElement>(FIRST_FOCUS)
    ;(first ?? element.querySelector<HTMLElement>('[data-popup-close]'))?.focus()
  }, [])

  // Back to what opened it, unless that is gone or the focus already moved on.
  useEffect(
    () => () => {
      if (opener instanceof HTMLElement && opener.isConnected && document.activeElement === document.body) {
        opener.focus()
      }
    },
    [opener],
  )

  return (
    <dialog
      ref={dialog}
      aria-labelledby={label ? undefined : titleId}
      aria-label={label}
      onCancel={(event) => {
        // A file picker inside also says "cancel" when it is closed; that isn't about the popup.
        if (event.target !== event.currentTarget) return
        event.preventDefault()
        onClose?.()
      }}
      // Some browsers close it themselves on a second Escape. "Your turn" opens again.
      onClose={(event) => {
        if (event.target !== event.currentTarget) return
        if (onClose) onClose()
        else dialog.current?.showModal()
      }}
      // Only a press that also started on the backdrop: selecting text may end there.
      onPointerDown={(event) => {
        pressedBackdrop.current = event.target === event.currentTarget
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget && pressedBackdrop.current) onClose?.()
      }}
      className="fixed inset-0 m-0 hidden size-full max-h-none max-w-none items-end justify-center overflow-hidden bg-transparent p-0 text-fg backdrop:bg-backdrop open:flex sm:items-center sm:p-6"
    >
      <div className="flex max-h-[92dvh] w-full flex-col rounded-t-[20px] bg-surface shadow-float sm:max-h-full sm:max-w-[420px] sm:rounded-[18px]">
        <div className="flex items-start gap-3 px-6 pt-6 sm:px-8 sm:pt-8">
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <h2 id={titleId} className="text-xl leading-[1.3] wrap-break-word">
              {title}
            </h2>
            {detail && <div className="text-[13px] text-fg-subtle">{detail}</div>}
          </div>
          {onClose && cross && (
            <IconButton label="Close" onClick={onClose} data-popup-close className="-mt-2.5 -mr-3.5">
              <CloseIcon size={16} />
            </IconButton>
          )}
        </div>
        {/* The bottom space is inside the part that scrolls, so nothing is cut off at the edge. */}
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 pb-6 sm:px-8 sm:pb-8">
          {children}
          {actions && <div className="mt-6 flex flex-wrap items-center gap-x-[22px] gap-y-2">{actions}</div>}
        </div>
      </div>
    </dialog>
  )
}

/**
 * A question (DESIGN.md, Popups): the title asks it, one or two sentences say what happens, the button repeats the verb.
 * The quiet answer changes nothing and has the focus, so Enter does no harm.
 */
export function Question({
  title,
  children,
  confirm,
  cancel = 'Cancel',
  danger = false,
  busy = false,
  error,
  onConfirm,
  onCancel,
}: {
  title: string
  children: ReactNode
  confirm: string
  cancel?: string
  danger?: boolean
  busy?: boolean
  /** An `ErrorMessage`, when it failed. */
  error?: ReactNode
  onConfirm: () => void
  onCancel: () => void
}) {
  return (
    <Popup
      title={title}
      cross={false}
      onClose={onCancel}
      actions={
        <>
          <Button
            variant={danger ? 'danger' : 'primary'}
            outlined={danger}
            disabled={busy}
            onClick={onConfirm}
          >
            {confirm}
          </Button>
          <Button variant="text" data-autofocus onClick={onCancel}>
            {cancel}
          </Button>
        </>
      }
    >
      <div className="mt-2.5 flex flex-col gap-3 text-[15px] leading-[1.55] text-fg-muted">
        {children}
        {error}
      </div>
    </Popup>
  )
}
