import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import { useMe } from '../api/auth'
import { useBoard } from '../api/board'
import { isUnauthorized, toUserMessage } from '../api/errors'
import { isAdmin } from '../api/types'
import { Banner, Button, ErrorMessage, Sheet, Spinner } from '../components/ui'
import { serverTime, useTick } from '../lib/time'
import { ActivityCard } from './ActivityCard'
import { AdminEventBar } from './AdminEventBar'
import { queuesOpen } from './places'
import { QueueSheet } from './QueueSheet'
import { StatusBlock } from './StatusBlock'
import { TurnSheet } from './TurnSheet'
import { useQueueActions } from './useQueueActions'

/** The home screen: the board, polled every 2 seconds (DESIGN.md, Layout). */
export function BoardPage() {
  const me = useMe().data
  const board = useBoard()
  const actions = useQueueActions()
  const tick = useTick()
  const navigate = useNavigate()
  const [detailsFor, setDetailsFor] = useState<number | null>(null)
  const [confirmDoneFor, setConfirmDoneFor] = useState<number | null>(null)

  // The login lapsed and could not be refreshed: back to the login screen.
  useEffect(() => {
    if (board.isError && isUnauthorized(board.error)) navigate('/login', { replace: true })
  }, [board.isError, board.error, navigate])

  if (!me) return null
  if (board.isPending) return <Spinner label="Loading the queues…" />
  if (board.isError && !board.data) return <ErrorMessage>{toUserMessage(board.error)}</ErrorMessage>
  const data = board.data
  const now = serverTime(data.now, board.dataUpdatedAt, data.pausedSince, tick)
  const open = queuesOpen(data)
  const admin = isAdmin(me)

  // Done ends a play and frees the seat: it asks first. Every other action runs at once.
  const act = (activityId: number, action: 'join' | 'leave' | 'accept' | 'done') => {
    if (action === 'done') setConfirmDoneFor(activityId)
    else void actions.run(activityId, action)
  }
  const detailsActivity = data.activities.find((activity) => activity.id === detailsFor)
  const doneActivity = data.activities.find((activity) => activity.id === confirmDoneFor)
  const offered = data.activities.find((activity) =>
    activity.offered.some((player) => player.userId === me.id),
  )

  return (
    <div className="flex flex-col gap-4 sm:gap-5">
      {admin && <AdminEventBar board={data} />}
      {!admin && data.session === null && (
        <Banner tone="info">The queues are closed. They open when the admin starts the event.</Banner>
      )}
      {!admin && data.pausedSince !== null && (
        <Banner tone="warning">
          The queues are paused: nothing moves and timers stand still until they resume.
        </Banner>
      )}
      {board.isError && (
        <ErrorMessage>{toUserMessage(board.error)} Showing the last known state.</ErrorMessage>
      )}
      <StatusBlock board={data} me={me.id} now={now} />
      {data.activities.length === 0 ? (
        <Banner tone="info">No activity is open yet.</Banner>
      ) : (
        <div className="grid items-stretch gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
          {data.activities.map((activity) => (
            <ActivityCard
              key={activity.id}
              activity={activity}
              me={me.id}
              now={now}
              open={open}
              busy={actions.pending !== null}
              error={detailsFor === activity.id ? null : actions.errorFor(activity.id)}
              onAction={(action) => act(activity.id, action)}
              onOpenDetails={() => setDetailsFor(activity.id)}
            />
          ))}
        </div>
      )}

      {detailsActivity && (
        <QueueSheet
          activity={detailsActivity}
          me={me.id}
          now={now}
          open={open}
          busy={actions.pending !== null}
          error={actions.errorFor(detailsActivity.id)}
          maxCatchUpCycles={data.queueSettings.maxCatchUpCycles}
          onAction={(action) => act(detailsActivity.id, action)}
          onClose={() => setDetailsFor(null)}
        />
      )}
      {doneActivity && (
        <Sheet
          title={`End your play on ${doneActivity.name}?`}
          onClose={() => setConfirmDoneFor(null)}
          footer={
            <>
              <Button
                size="lg"
                onClick={() => {
                  setConfirmDoneFor(null)
                  void actions.run(doneActivity.id, 'done')
                }}
              >
                End my play
              </Button>
              <Button variant="ghost" onClick={() => setConfirmDoneFor(null)}>
                Keep playing
              </Button>
            </>
          }
        >
          <p className="pb-2 text-[15px] text-fg-muted">Your seat goes to the next player.</p>
        </Sheet>
      )}
      <TurnSheet
        board={data}
        me={me.id}
        now={now}
        busy={actions.pending !== null}
        error={offered ? actions.errorFor(offered.id) : null}
        onAccept={(activityId) => void actions.run(activityId, 'accept')}
        onSkip={(activityId) => void actions.run(activityId, 'skip')}
      />
    </div>
  )
}
