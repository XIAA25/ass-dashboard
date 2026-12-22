import { toUserMessage } from '../api/errors'
import type { Board } from '../api/types'
import { Button, ErrorMessage, Sheet } from '../components/ui'
import { formatDuration, secondsBetween } from '../lib/time'
import { offerOf, playingActivityOf } from './places'
import { useTurnAlert } from './useTurnAlert'

/**
 * "Your turn" (DESIGN.md): a sheet that only the player's choice closes, with a countdown ring, Accept and Skip,
 * and a note when accepting ends a play elsewhere. Hidden while paused (nothing can be accepted then).
 */
export function TurnSheet({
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
  // The admin's accept time only sizes the ring; the deadline itself always comes from the backend. An offer made
  // before the setting was shortened can have more left than the new total: the ring is then full.
  const total = playingElsewhere
    ? board.queueSettings.crossActivityTurnOfferSeconds
    : board.queueSettings.turnOfferSeconds
  const fraction = Math.min(1, left / total)
  const circumference = 2 * Math.PI * 70

  return (
    <Sheet
      title="It's your turn!"
      label={`Your turn on ${offer.activity.name}`}
      footer={
        <>
          {error !== null && <ErrorMessage>{toUserMessage(error)}</ErrorMessage>}
          <Button size="lg" disabled={busy} onClick={() => onAccept(offer.activity.id)}>
            Accept my turn
          </Button>
          <Button variant="secondary" disabled={busy} onClick={() => onSkip(offer.activity.id)}>
            Skip this turn
          </Button>
        </>
      }
    >
      <div className="flex flex-col items-center gap-4 pt-2 pb-1">
        <div className="relative size-40">
          <svg viewBox="0 0 160 160" className="size-40 -rotate-90" aria-hidden="true">
            <circle cx="80" cy="80" r="70" fill="none" strokeWidth="10" className="stroke-surface-2" />
            <circle
              cx="80"
              cy="80"
              r="70"
              fill="none"
              strokeWidth="10"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={circumference * (1 - fraction)}
              className="stroke-primary transition-[stroke-dashoffset] duration-1000 ease-linear"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="timer text-4xl font-bold">{formatDuration(left)}</span>
            <span className="text-xs text-fg-subtle">to accept</span>
          </div>
        </div>
        <p className="font-display text-[28px] leading-tight font-bold">{offer.activity.name}</p>
        {playingElsewhere && playingElsewhere.id !== offer.activity.id && (
          <p className="rounded-xl bg-secondary-soft px-3.5 py-2.5 text-center text-sm text-fg">
            You are playing <strong>{playingElsewhere.name}</strong>: accepting ends that play.
          </p>
        )}
      </div>
    </Sheet>
  )
}
