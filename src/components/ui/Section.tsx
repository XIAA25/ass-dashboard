import { useId, type ReactNode } from 'react'

/** One part of a page (DESIGN.md): space sets it apart, never a line or a box. */
export function Section({
  title,
  label,
  control,
  className,
  children,
}: {
  title?: ReactNode
  /** The accessible name of a part without a title. */
  label?: string
  /** At the right of the title: how it is sorted, what can be added. */
  control?: ReactNode
  /** Until the last screen moved to the new design. */
  className?: string
  children: ReactNode
}) {
  const titleId = useId()
  return (
    <section
      aria-labelledby={title ? titleId : undefined}
      aria-label={title ? undefined : label}
      className={className}
    >
      {title && (
        <div className="-mt-3 mb-1 flex min-h-11 items-center justify-between gap-6">
          <h2 id={titleId} className="text-sm font-normal tracking-normal text-fg-subtle">
            {title}
          </h2>
          {control}
        </div>
      )}
      {children}
    </section>
  )
}
