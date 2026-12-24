import { useState } from 'react'
import { useMe } from '../api/auth'
import { useBoard } from '../api/board'
import { useBranding } from '../api/branding'
import { toUserMessage } from '../api/errors'
import { isAdmin } from '../api/types'
import { useLoginLapsed } from '../auth/useLoginLapsed'
import { Banner, Button, ErrorMessage, Page, Question, Spinner } from '../components/ui'
import { DinnerLine } from '../dinner/DinnerLine'
import { serverTime, useTick } from '../lib/time'
import { DEFAULT_BRANDING } from '../theme/branding'
import { ActivityOrderPopup } from './ActivityOrderPopup'
import { ActivityRow } from './ActivityRow'
import { AdminEventLine } from './AdminEventLine'
import { playingActivityOf, queuesOpen } from './places'
import { PlayerPickerPopup } from './PlayerPickerPopup'
import { QueuePopup } from './QueuePopup'
import { StatusBlock } from './StatusBlock'
import { TurnPopup } from './TurnPopup'
import { useQueueActions } from './useQueueActions'

/** The popup open on the board. One at a time: a next step takes the place of the one before (DESIGN.md, Popups). */
type OpenPopup = { kind: 'order' } | { kind: 'queue' | 'picker' | 'done'; activityId: number }

/** The home screen: the board, polled every 2 seconds (DESIGN.md, Board). */
export function BoardPage() {
  const me = useMe().data
  const board = useBoard()
  const { currencyName } = useBranding().data ?? DEFAULT_BRANDING
  const actions = useQueueActions()
  const tick = useTick()
  const [popup, setPopup] = useState<OpenPopup | null>(null)

  useLoginLapsed(board.error)

  if (!me) return null
  if (board.isPending) return <Spinner label="Loading the queues…" />
  if (board.isError && !board.data) return <ErrorMessage>{toUserMessage(board.error)}</ErrorMessage>
  const data = board.data
  const now = serverTime(data.now, board.dataUpdatedAt, data.pausedSince, tick)
  const open = queuesOpen(data)
  const admin = isAdmin(me)
  const close = () => setPopup(null)

  // Done ends a play and frees the seat: it asks first. Every other action runs at once.
  const act = (activityId: number, action: 'join' | 'leave' | 'accept' | 'done') => {
    if (action === 'done') setPopup({ kind: 'done', activityId })
    else void actions.run(activityId, action)
  }
  // Found again on every read: gone when the admin switched the activity off meanwhile.
  const activity =
    popup && popup.kind !== 'order' ? data.activities.find((one) => one.id === popup.activityId) : undefined
  const offered = data.activities.find((one) => one.offered.some((player) => player.userId === me.id))

  return (
    <Page width="board">
      <div className="flex flex-col gap-7">
        {admin && <AdminEventLine board={data} />}
        {!admin && data.session === null && (
          <Banner tone="info">The queues are closed. They open when the admin starts the event.</Banner>
        )}
        {data.pausedSince !== null && (
          <Banner tone="warning">
            The queues are paused: nothing moves and timers stand still until they resume.
          </Banner>
        )}
        {board.isError && (
          <ErrorMessage>{toUserMessage(board.error)} Showing the last known state.</ErrorMessage>
        )}
        <StatusBlock
          board={data}
          me={me.id}
          now={now}
          open={open}
          onDone={(activityId) => act(activityId, 'done')}
        />
        <div className="flex flex-col gap-4">
          <DinnerLine me={me.id} />
          {data.activities.length === 0 ? (
            <Banner tone="info">No activity is open yet.</Banner>
          ) : (
            <div>
              {data.activities.map((one) => (
                <ActivityRow
                  key={one.id}
                  activity={one}
                  me={me.id}
                  now={now}
                  disabled={!open}
                  error={activity?.id === one.id || offered?.id === one.id ? null : actions.errorFor(one.id)}
                  onAction={(action) => act(one.id, action)}
                  onOpen={() => setPopup({ kind: 'queue', activityId: one.id })}
                />
              ))}
              {data.activities.length > 1 && (
                <div className="mt-3">
                  <Button variant="text" onClick={() => setPopup({ kind: 'order' })}>
                    Change the order
                  </Button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {popup?.kind === 'order' && <ActivityOrderPopup activities={data.activities} onClose={close} />}

      {popup?.kind === 'queue' && activity && (
        <QueuePopup
          activity={activity}
          me={me.id}
          now={now}
          open={open}
          busy={actions.busy}
          error={actions.errorFor(activity.id)}
          currencyName={me.metaGameOptIn ? currencyName : null}
          maxCatchUpCycles={data.queueSettings.maxCatchUpCycles}
          onAction={(action) => act(activity.id, action)}
          onClose={close}
          admin={
            admin
              ? {
                  onAction: (action, userId) => void actions.runAsAdmin(activity.id, action, userId),
                  onAdd: () => {
                    // What went wrong in the queue popup does not belong in the picker.
                    actions.clearError()
                    setPopup({ kind: 'picker', activityId: activity.id })
                  },
                  playsElsewhere: (userId) => {
                    const playing = playingActivityOf(data, userId)
                    return playing && playing.id !== activity.id ? playing.name : null
                  },
                }
              : null
          }
        />
      )}

      {popup?.kind === 'picker' && activity && (
        <PlayerPickerPopup
          board={data}
          activity={activity}
          disabled={!open || actions.busy}
          error={actions.errorFor(activity.id)}
          onAction={(action, userId) =>
            void actions.runAsAdmin(activity.id, action, userId).then((added) => {
              // Back to the queue, where the admin sees them arrive. A failure stays here, with the picker.
              if (added) setPopup({ kind: 'queue', activityId: activity.id })
            })
          }
          onClose={() => {
            actions.clearError()
            setPopup({ kind: 'queue', activityId: activity.id })
          }}
        />
      )}

      {popup?.kind === 'done' && activity && (
        <Question
          title="End your play?"
          confirm="End my play"
          cancel="Keep playing"
          onCancel={close}
          onConfirm={() => {
            close()
            void actions.run(activity.id, 'done')
          }}
        >
          <p>Your seat on {activity.name} goes to the next player.</p>
        </Question>
      )}

      <TurnPopup
        board={data}
        me={me.id}
        now={now}
        busy={actions.busy}
        error={offered ? actions.errorFor(offered.id) : null}
        onAccept={(activityId) => void actions.run(activityId, 'accept')}
        onSkip={(activityId) => void actions.run(activityId, 'skip')}
      />
    </Page>
  )
}
