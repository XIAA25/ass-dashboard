import { useState } from 'react'
import type { QueueAction } from '../api/board'
import { toUserMessage } from '../api/errors'
import type { BoardActivity } from '../api/types'
import { Modal } from '../components/Modal'
import { Button, Card, ErrorMessage } from '../components/ui'
import { placeIn } from './places'
import { Countdown, Elapsed, FairnessBadges, PlayerName } from './PlayerList'

/**
 * One activity: seats in use, who plays, who holds an offer, the waiting order, and what the logged-in player can
 * do there. Buttons only offer what the backend allows in the player's current state; it checks again anyway.
 */
export function ActivityCard({
  activity,
  me,
  now,
  open,
  pendingAction,
  error,
  onAction,
}: {
  activity: BoardActivity
  me: number
  now: number
  /** A session runs and the queues are not paused. */
  open: boolean
  pendingAction: QueueAction | null
  error: unknown
  onAction: (action: QueueAction) => void
}) {
  const place = placeIn(activity, me)
  const [confirmingDone, setConfirmingDone] = useState(false)
  const busy = pendingAction !== null
  const full = activity.playing.length + activity.offered.length >= activity.capacity

  return (
    <article aria-label={activity.name}>
      <Card className={place ? 'ring-2 ring-brand-muted' : ''}>
        <div className="mb-3 flex items-start justify-between gap-3">
          <h2 className="text-lg font-semibold">{activity.name}</h2>
          <span
            className="shrink-0 rounded-full bg-brand-soft px-2.5 py-0.5 text-sm font-semibold text-brand-strong"
            title="Players playing / seats"
          >
            {activity.playing.length}/{activity.capacity}
          </span>
        </div>

        <section aria-label="Playing" className="mb-2 flex flex-col gap-1">
          {activity.playing.length === 0 && activity.offered.length === 0 && (
            <p className="text-sm text-zinc-500">{full ? 'All seats taken' : 'Free: nobody is playing'}</p>
          )}
          {activity.playing.map((player) => (
            <div key={player.userId} className="flex items-center justify-between gap-2">
              <span className="text-sm">
                ▶ <PlayerName player={player} me={me} />
              </span>
              {player.playStartedAt && <Elapsed since={player.playStartedAt} now={now} />}
            </div>
          ))}
          {activity.offered.map((player) => (
            <div key={player.userId} className="flex items-center justify-between gap-2">
              <span className="text-sm">
                Turn offered to <PlayerName player={player} me={me} />
              </span>
              {player.offerExpiresAt && <Countdown until={player.offerExpiresAt} now={now} />}
            </div>
          ))}
        </section>

        {activity.waiting.length > 0 && (
          <section aria-label="Waiting">
            <h3 className="mt-3 mb-1 text-xs font-semibold tracking-wide text-zinc-500 uppercase">
              Waiting ({activity.waiting.length})
            </h3>
            <ol className="flex flex-col gap-1.5">
              {activity.waiting.map((player, index) => (
                <li
                  key={player.userId}
                  className={`flex flex-wrap items-center gap-x-2 gap-y-1 rounded-lg px-2 py-1 ${player.userId === me ? 'bg-brand-soft' : ''}`}
                >
                  <span className="w-5 text-sm text-zinc-500 tabular-nums">{index + 1}.</span>
                  <PlayerName player={player} me={me} />
                  <FairnessBadges player={player} />
                </li>
              ))}
            </ol>
          </section>
        )}

        <div className="mt-4 flex flex-wrap items-center gap-2">
          {place === null && (
            <Button disabled={!open || busy} onClick={() => onAction('join')}>
              {pendingAction === 'join' ? 'Joining…' : 'Join'}
            </Button>
          )}
          {place?.kind === 'waiting' && (
            <Button variant="secondary" disabled={!open || busy} onClick={() => onAction('leave')}>
              Leave the queue
            </Button>
          )}
          {place?.kind === 'offered' && (
            <>
              <Button disabled={!open || busy} onClick={() => onAction('accept')}>
                Accept my turn
              </Button>
              <Button variant="secondary" disabled={!open || busy} onClick={() => onAction('skip')}>
                Skip
              </Button>
            </>
          )}
          {place?.kind === 'playing' && (
            <Button disabled={!open || busy} onClick={() => setConfirmingDone(true)}>
              Done playing
            </Button>
          )}
        </div>
        {error !== null && (
          <div className="mt-3">
            <ErrorMessage>{toUserMessage(error)}</ErrorMessage>
          </div>
        )}

        {confirmingDone && (
          <Modal title={`End your play on ${activity.name}?`}>
            <p className="mb-4 text-sm text-zinc-600">Your seat goes to the next player.</p>
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setConfirmingDone(false)}>
                Keep playing
              </Button>
              <Button
                onClick={() => {
                  setConfirmingDone(false)
                  onAction('done')
                }}
              >
                End my play
              </Button>
            </div>
          </Modal>
        )}
      </Card>
    </article>
  )
}
