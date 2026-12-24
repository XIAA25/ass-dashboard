import { toUserMessage } from '../api/errors'
import type { Board } from '../api/types'
import { Button, ErrorMessage, Popup } from '../components/ui'
import { formatDuration, secondsBetween } from '../lib/time'
import { offerOf, playingActivityOf } from './places'
import { useTurnAlert } from './useTurnAlert'

/**
 * "Your turn" (DESIGN.md): a popup that only the player's choice closes, with a countdown, and a line when accepting ends
 * a play elsewhere. Hidden while paused: nothing can be accepted then.
 */
export function TurnPopup({
  board,
  me,
  now,
  busy,
  error,
  onAccept,
  onSkip,
}: {
  board: Board
  me: number
  now: number
  busy: boolean
  error: unknown
  onAccept: (activityId: number) => void
  onSkip: (activityId: number) => void
}) {
  const offer = board.pausedSince === null ? offerOf(board, me) : null
  const playingElsewhere = offer ? playingActivityOf(board, me) : null
  useTurnAlert(
    offer ? `${offer.activity.id}@${offer.player.offerExpiresAt}` : null,
    offer?.activity.name ?? null,
  )
  if (!offer || !offer.player.offerExpiresAt) return null

  const left = Math.max(0, secondsBetween(now, offer.player.offerExpiresAt))
  // The admin's accept time only sizes the line; the deadline itself always comes from the backend. An offer made
  // before the setting was shortened can have more left than the new total: the line is then full.
  const total = playingElsewhere
    ? board.queueSettings.crossActivityTurnOfferSeconds
    : board.queueSettings.turnOfferSeconds
  const fraction = Math.min(1, left / total)

  return (
    <Popup title="It’s your turn" detail={offer.activity.name} label={`Your turn on ${offer.activity.name}`}>
      <div className="flex flex-col items-center pt-7 text-center">
        <p className="timer text-7xl leading-none tracking-[-0.05em]">{formatDuration(left)}</p>
        <p className="mt-3 text-[13px] text-fg-subtle">left to accept</p>
        <div aria-hidden="true" className="mt-7 h-0.5 w-full bg-border">
          <div
            className="h-full origin-left bg-primary transition-transform duration-1000 ease-linear"
            style={{ transform: `scaleX(${fraction})` }}
          />
        </div>
        {playingElsewhere && playingElsewhere.id !== offer.activity.id && (
          <p className="mt-6 text-sm text-fg-muted">
            You are playing {playingElsewhere.name}: accepting ends that play.
          </p>
        )}
        {error !== null && (
          <div className="mt-6 w-full text-left">
            <ErrorMessage>{toUserMessage(error)}</ErrorMessage>
          </div>
        )}
        <div className="mt-7 flex flex-col items-center gap-2">
          <Button disabled={busy} onClick={() => onAccept(offer.activity.id)}>
            Accept my turn
          </Button>
          <Button variant="text" disabled={busy} onClick={() => onSkip(offer.activity.id)}>
            Skip this turn
          </Button>
        </div>
      </div>
    </Popup>
  )
}
