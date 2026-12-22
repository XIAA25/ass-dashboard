import { useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import { useMe } from '../api/auth'
import { useBoard } from '../api/board'
import { isUnauthorized, toUserMessage } from '../api/errors'
import { forgetUser } from '../api/queryClient'
import { isAdmin } from '../api/types'
import { Banner, Button, ErrorMessage, Sheet, Spinner } from '../components/ui'
import { serverTime, useTick } from '../lib/time'
import { ActivityCard } from './ActivityCard'
import { ActivityOrderSheet } from './ActivityOrderSheet'
import { AdminEventBar } from './AdminEventBar'
import { playingActivityOf, queuesOpen } from './places'
import { PlayerPickerSheet } from './PlayerPickerSheet'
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
  const queryClient = useQueryClient()
  const [detailsFor, setDetailsFor] = useState<number | null>(null)
  // The admin's player picker takes the place of the queue sheet of `detailsFor`.
  const [picking, setPicking] = useState(false)
  const [arranging, setArranging] = useState(false)
  const [confirmDoneFor, setConfirmDoneFor] = useState<number | null>(null)

  // The login lapsed and could not be refreshed, or the player was banned: back to the login screen.
  useEffect(() => {
    if (board.isError && isUnauthorized(board.error)) {
      forgetUser(queryClient)
      navigate('/login', { replace: true })
    }
  }, [board.isError, board.error, queryClient, navigate])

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
        <div className="flex flex-col gap-2">
          {data.activities.length > 1 && (
            <button
              type="button"
              onClick={() => setArranging(true)}
              className="flex h-11 items-center self-end rounded-md px-1 text-[13px] font-semibold text-secondary-ink hover:underline"
            >
              Change the order
            </button>
          )}
          <div className="grid items-stretch gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
            {data.activities.map((activity) => (
              <ActivityCard
                key={activity.id}
                activity={activity}
                me={me.id}
                now={now}
                open={open}
                busy={actions.busy}
                error={detailsFor === activity.id ? null : actions.errorFor(activity.id)}
                onAction={(action) => act(activity.id, action)}
                onOpenDetails={() => {
                  setPicking(false)
                  setDetailsFor(activity.id)
                }}
              />
            ))}
          </div>
        </div>
      )}

      {arranging && <ActivityOrderSheet activities={data.activities} onClose={() => setArranging(false)} />}

      {detailsActivity && picking && (
        <PlayerPickerSheet
          board={data}
          activity={detailsActivity}
          me={me.id}
          disabled={!open || actions.busy}
          error={actions.errorFor(detailsActivity.id)}
          onAction={(action, userId) =>
            void actions.runAsAdmin(detailsActivity.id, action, userId).then((succeeded) => {
              if (succeeded) setPicking(false)
            })
          }
          onClose={() => {
            actions.clearError()
            setPicking(false)
          }}
        />
      )}
      {detailsActivity && !picking && (
        <QueueSheet
          activity={detailsActivity}
          me={me.id}
          now={now}
          open={open}
          busy={actions.busy}
          error={actions.errorFor(detailsActivity.id)}
          maxCatchUpCycles={data.queueSettings.maxCatchUpCycles}
          onAction={(action) => act(detailsActivity.id, action)}
          onClose={() => setDetailsFor(null)}
          admin={
            admin
              ? {
                  onAction: (action, userId) => void actions.runAsAdmin(detailsActivity.id, action, userId),
                  onAdd: () => {
                    actions.clearError()
                    setPicking(true)
                  },
                  playsElsewhere: (userId) => {
                    const playing = playingActivityOf(data, userId)
                    return playing && playing.id !== detailsActivity.id ? playing.name : null
                  },
                }
              : null
          }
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
        busy={actions.busy}
        error={offered ? actions.errorFor(offered.id) : null}
        onAccept={(activityId) => void actions.run(activityId, 'accept')}
        onSkip={(activityId) => void actions.run(activityId, 'skip')}
      />
    </div>
  )
}
