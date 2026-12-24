import type { ReactNode } from 'react'
import { useModal } from './useModal'

/** Covers the whole screen for one moment (DESIGN.md, Pulling): something on top, the content, a button at the bottom. */
export function FullScreen({
  label,
  top,
  bottom,
  onClose,
  children,
}: {
  label: string
  top?: ReactNode
  bottom: ReactNode
  onClose: () => void
  children: ReactNode
}) {
  return (
    <dialog
      {...useModal(onClose)}
      aria-label={label}
      className="fixed inset-0 m-0 hidden size-full max-h-none max-w-none flex-col items-center overflow-y-auto bg-bg px-5 pt-5 pb-7 text-fg open:flex sm:px-10 sm:pb-12"
    >
      <div className="flex min-h-11 w-full max-w-[840px] shrink-0 items-center justify-between gap-6">
        {top}
      </div>
      <div className="flex w-full max-w-[420px] flex-1 flex-col items-center justify-center py-4">
        {children}
      </div>
      <div className="shrink-0">{bottom}</div>
    </dialog>
  )
}
