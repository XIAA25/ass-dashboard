import type { FormEvent, ReactNode } from 'react'
import { toUserMessage } from '../../api/errors'
import { Button, ErrorMessage } from '../../components/ui'

/** The frame of a settings tab (DESIGN.md): its fields, then "Save" with a short confirmation beside it. */
export function SettingsForm({
  disabled,
  error,
  saved,
  onSave,
  children,
}: {
  /** Something is missing, or it is being saved. */
  disabled: boolean
  error: unknown
  /** The confirmation, once it is saved. */
  saved: string | false
  onSave: () => Promise<void>
  children: ReactNode
}) {
  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    void onSave()
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-7">
      {children}
      {error !== null && <ErrorMessage>{toUserMessage(error)}</ErrorMessage>}
      <div className="flex flex-wrap items-center gap-x-[22px] gap-y-2">
        <Button type="submit" disabled={disabled}>
          Save
        </Button>
        <p role="status" className="text-sm text-fg-subtle">
          {saved}
        </p>
      </div>
    </form>
  )
}
