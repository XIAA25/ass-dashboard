import { useEffect } from 'react'
import { useNavigate } from 'react-router'
import { useMe } from '../api/auth'
import { useBoard } from '../api/board'
import { isUnauthorized, toUserMessage } from '../api/errors'
import { isAdmin } from '../api/types'
import { ErrorMessage, Spinner } from '../components/ui'
import { serverTime, useTick } from '../lib/time'
import { ActivityCard } from './ActivityCard'
import { AdminControls } from './AdminControls'
import { MyStatus } from './MyStatus'
import { queuesOpen } from './places'
import { TurnOverlay } from './TurnOverlay'
import { useQueueActions } from './useQueueActions'

/** The home screen: every activity that is on with its queue, polled every 2 seconds. */
export function BoardPage() {
  const me = useMe().data
  const board = useBoard()
  const actions = useQueueActions()
  const tick = useTick()
  const navigate = useNavigate()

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
  // The overlay covers the cards, so a failed accept or skip is shown in the overlay itself.
  const offeredActivity = data.activities.find((activity) =>
    activity.offered.some((player) => player.userId === me.id),
  )
  const offeredActivityError = offeredActivity ? actions.errorFor(offeredActivity.id) : null

  return (
    <div className="flex flex-col gap-4">
      {isAdmin(me) && <AdminControls board={data} />}
      {data.session === null && (
        <p
          role="status"
          className="rounded-xl border border-zinc-300 bg-white px-4 py-3 text-sm text-zinc-700"
        >
          The queues are closed. They open when the admin starts the evening.
        </p>
      )}
      {data.pausedSince !== null && (
        <p
          role="status"
          className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900"
        >
          The queues are paused: nothing moves and timers stand still until the admin resumes them.
        </p>
      )}
      {board.isError && (
        // Keep showing the last board; say it may be out of date.
        <ErrorMessage>{toUserMessage(board.error)} Showing the last known state.</ErrorMessage>
      )}
      <MyStatus board={data} me={me.id} now={now} />
      {data.activities.length === 0 ? (
        <p className="text-sm text-zinc-600">No activity is open yet.</p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {data.activities.map((activity) => (
            <ActivityCard
              key={activity.id}
              activity={activity}
              me={me.id}
              now={now}
              open={open}
              pendingAction={actions.pending?.activityId === activity.id ? actions.pending.action : null}
              error={actions.errorFor(activity.id)}
              onAction={(action) => void actions.run(activity.id, action)}
            />
          ))}
        </div>
      )}
      <TurnOverlay
        board={data}
        me={me.id}
        now={now}
        busy={actions.pending !== null}
        error={offeredActivityError}
        onAccept={(activityId) => void actions.run(activityId, 'accept')}
        onSkip={(activityId) => void actions.run(activityId, 'skip')}
      />
    </div>
  )
}
