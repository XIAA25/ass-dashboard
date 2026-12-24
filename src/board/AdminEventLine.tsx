import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { boardKeys, pauseAction, sessionAction } from '../api/board'
import { toUserMessage } from '../api/errors'
import type { Board } from '../api/types'
import { Button, ErrorMessage, Question } from '../components/ui'

const clockTime = (iso: string) =>
  new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })

/** The admin runs the event from one quiet line on the board: start it, pause and resume the queues, end it. */
export function AdminEventLine({ board }: { board: Board }) {
  const queryClient = useQueryClient()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<unknown>(null)
  const [confirmingEnd, setConfirmingEnd] = useState(false)

  async function run(action: () => Promise<void>) {
    setBusy(true)
    setError(null)
    try {
      await action()
    } catch (failure) {
      setError(failure)
    } finally {
      setBusy(false)
      await queryClient.invalidateQueries({ queryKey: boardKeys.board })
    }
  }

  const { session, pausedSince } = board
  const status = !session
    ? 'No event running'
    : pausedSince
      ? `Paused since ${clockTime(pausedSince)}`
      : `Event running since ${clockTime(session.startedAt)}`
  const dot = !session ? 'bg-border-strong' : pausedSince ? 'bg-warning' : 'bg-success'

  return (
    <section aria-label="Event" className="flex flex-col gap-3">
      <div className="flex min-h-11 flex-wrap items-center gap-x-5">
        <p className="flex min-w-0 flex-1 items-center gap-2 text-sm whitespace-nowrap text-fg-subtle">
          <span aria-hidden="true" className={`size-1.5 shrink-0 rounded-full ${dot}`} />
          <span data-testid="event-status">{status}</span>
        </p>
        {!session && (
          <Button disabled={busy} onClick={() => void run(() => sessionAction('start'))}>
            Start the event
          </Button>
        )}
        {session && (
          <>
            <Button
              variant="text"
              disabled={busy}
              onClick={() => void run(() => pauseAction(pausedSince ? 'resume' : 'pause'))}
            >
              {pausedSince ? 'Resume' : 'Pause'}
            </Button>
            <Button variant="text" disabled={busy} onClick={() => setConfirmingEnd(true)}>
              End event
            </Button>
          </>
        )}
      </div>
      {error !== null && <ErrorMessage>{toUserMessage(error)}</ErrorMessage>}
      {confirmingEnd && (
        <Question
          title="End the event?"
          confirm="End the event"
          cancel="Keep going"
          danger
          onCancel={() => setConfirmingEnd(false)}
          onConfirm={() => {
            setConfirmingEnd(false)
            void run(() => sessionAction('end'))
          }}
        >
          <p>
            Every play ends and every queue is emptied, ready for next time. Tonight’s cycles stay in the
            history.
          </p>
        </Question>
      )}
    </section>
  )
}
