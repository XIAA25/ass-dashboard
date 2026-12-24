import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { boardKeys, pauseAction, sessionAction } from '../api/board'
import { toUserMessage } from '../api/errors'
import type { Board } from '../api/types'
import { Button, Section, ErrorMessage, Sheet } from '../components/ui'

/** The admin runs the event from the board: start it, pause and resume the queues, end it (DESIGN.md: "event"). */
export function AdminEventBar({ board }: { board: Board }) {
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

  const session = board.session
  const paused = board.pausedSince !== null
  const inQueues = new Set(
    board.activities.flatMap((activity) =>
      [...activity.playing, ...activity.offered, ...activity.waiting].map((player) => player.userId),
    ),
  ).size
  const status = session === null ? 'No event running' : paused ? 'Event paused' : 'Event running'
  const dot = session === null ? 'bg-border-strong' : paused ? 'bg-warning' : 'bg-success'

  return (
    <Section className="flex flex-col gap-3 sm:flex-row sm:items-center">
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <span aria-hidden="true" className={`size-2.5 shrink-0 rounded-full ${dot}`} />
        <div className="flex min-w-0 flex-col">
          <span className="text-[15px] font-medium" data-testid="event-status">
            {status}
          </span>
          {session && (
            <span className="text-[13px] text-fg-subtle">
              Since{' '}
              {new Date(session.startedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} ·{' '}
              {inQueues} {inQueues === 1 ? 'player' : 'players'} in queues
            </span>
          )}
        </div>
      </div>
      <div className="flex flex-wrap gap-x-6">
        {session === null && (
          <Button disabled={busy} onClick={() => void run(() => sessionAction('start'))}>
            Start the event
          </Button>
        )}
        {session !== null &&
          (paused ? (
            <Button disabled={busy} onClick={() => void run(() => pauseAction('resume'))}>
              Resume the queues
            </Button>
          ) : (
            <Button variant="secondary" disabled={busy} onClick={() => void run(() => pauseAction('pause'))}>
              Pause the queues
            </Button>
          ))}
        {session !== null && (
          <Button variant="danger" disabled={busy} onClick={() => setConfirmingEnd(true)}>
            End the event
          </Button>
        )}
      </div>
      {error !== null && <ErrorMessage>{toUserMessage(error)}</ErrorMessage>}
      {confirmingEnd && (
        <Sheet
          title="End the event?"
          onClose={() => setConfirmingEnd(false)}
          footer={
            <>
              <Button
                variant="danger"
                size="lg"
                onClick={() => {
                  setConfirmingEnd(false)
                  void run(() => sessionAction('end'))
                }}
              >
                End the event
              </Button>
              <Button variant="ghost" onClick={() => setConfirmingEnd(false)}>
                Keep going
              </Button>
            </>
          }
        >
          <p className="pb-2 text-[15px] text-fg-muted">
            Every play ends and every queue is emptied, ready for next time. Tonight's cycles stay in the
            history.
          </p>
        </Sheet>
      )}
    </Section>
  )
}
