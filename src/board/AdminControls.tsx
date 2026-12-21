import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { boardKeys, pauseAction, sessionAction } from '../api/board'
import { toUserMessage } from '../api/errors'
import type { Board } from '../api/types'
import { Modal } from '../components/Modal'
import { Button, Card, ErrorMessage } from '../components/ui'

/** The admin runs the evening: start and end the session, pause and resume every queue. */
export function AdminControls({ board }: { board: Board }) {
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

  const running = board.session !== null
  const paused = board.pausedSince !== null
  return (
    <Card className="flex flex-col gap-3 p-4">
      <div className="flex flex-wrap items-center gap-2">
        <span className="mr-auto text-sm font-semibold text-zinc-700">
          Admin · {running ? (paused ? 'evening running, paused' : 'evening running') : 'no evening running'}
        </span>
        {!running && (
          <Button disabled={busy} onClick={() => void run(() => sessionAction('start'))}>
            Start the evening
          </Button>
        )}
        {paused ? (
          <Button disabled={busy} onClick={() => void run(() => pauseAction('resume'))}>
            Resume the queues
          </Button>
        ) : (
          running && (
            <Button variant="secondary" disabled={busy} onClick={() => void run(() => pauseAction('pause'))}>
              Pause the queues
            </Button>
          )
        )}
        {running && (
          <Button variant="danger" disabled={busy} onClick={() => setConfirmingEnd(true)}>
            End the evening
          </Button>
        )}
      </div>
      {error !== null && <ErrorMessage>{toUserMessage(error)}</ErrorMessage>}
      {confirmingEnd && (
        <Modal title="End the evening?">
          <p className="mb-4 text-sm text-zinc-600">
            Every play ends and every queue is emptied, ready for next time. Tonight's cycles stay in the
            history.
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setConfirmingEnd(false)}>
              Keep going
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                setConfirmingEnd(false)
                void run(() => sessionAction('end'))
              }}
            >
              End the evening
            </Button>
          </div>
        </Modal>
      )}
    </Card>
  )
}
