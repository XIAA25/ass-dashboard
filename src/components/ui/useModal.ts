import { useEffect, useLayoutEffect, useRef, useState, type SyntheticEvent } from 'react'

const FIRST_FOCUS = 'input, textarea, select, button:not([data-popup-close], :disabled), a[href]'

/**
 * Opens a `dialog` as the browser's own modal, which keeps the focus inside and gives Escape to the top one only. The
 * first thing to use gets the focus (or what is marked `data-autofocus`), and what opened it gets it back afterwards.
 *
 * @param onClose for Escape and a phone's back gesture; without it, the dialog stays until its content is gone
 */
export function useModal(onClose?: () => void) {
  const ref = useRef<HTMLDialogElement>(null)
  const [opener] = useState(() => document.activeElement)

  useLayoutEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (!dialog.open) dialog.showModal()
    const find = (selector: string) => dialog.querySelector<HTMLElement>(selector)
    ;(find('[data-autofocus]') ?? find(FIRST_FOCUS) ?? find('[data-popup-close]'))?.focus()
  }, [])

  // Unless that is gone, or the focus already moved on: to the popup that took this one's place.
  useEffect(
    () => () => {
      if (opener instanceof HTMLElement && opener.isConnected && document.activeElement === document.body) {
        opener.focus()
      }
    },
    [opener],
  )

  // Things inside a dialog can say "cancel" and "close" too, such as a file picker.
  const own = (event: SyntheticEvent) => event.target === event.currentTarget
  return {
    ref,
    onCancel: (event: SyntheticEvent) => {
      if (!own(event)) return
      event.preventDefault()
      onClose?.()
    },
    // Some browsers close it themselves on a second Escape. One that has to stay opens again.
    onClose: (event: SyntheticEvent) => {
      if (!own(event)) return
      if (onClose) onClose()
      else ref.current?.showModal()
    },
  }
}
