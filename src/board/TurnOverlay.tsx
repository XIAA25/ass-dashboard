import { useEffect } from 'react'
import { useBranding } from '../api/branding'
import { toUserMessage } from '../api/errors'
import type { Board } from '../api/types'
import { Modal } from '../components/Modal'
import { Button, ErrorMessage } from '../components/ui'
import { DEFAULT_BRANDING } from '../theme/branding'
import { offerOf, playingActivityOf } from './places'
import { Countdown } from './PlayerList'

/**
 * "Your turn!": a full-screen dialog while the logged-in player holds a turn offer, with the time left to accept.
 * When the player is playing elsewhere, it says that accepting ends that play (the backend switches activity).
 * The phone vibrates once per offer where supported, and the tab title flashes, for a PC with the tab hidden.
 */
export function TurnOverlay({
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
  /** The last failed action on the offered activity, shown here because the card is behind the dialog. */
  error: unknown
  onAccept: (activityId: number) => void
  onSkip: (activityId: number) => void
}) {
  // While paused, nothing can be accepted and the deadline stands still: no dialog, no alert.
  const offer = board.pausedSince === null ? offerOf(board, me) : null
  const playingElsewhere = offer ? playingActivityOf(board, me) : null
  useTurnAlert(
    offer ? `${offer.activity.id}@${offer.player.offerExpiresAt}` : null,
    offer?.activity.name ?? null,
  )

  if (!offer) return null
  return (
    <Modal title={<>Your turn on {offer.activity.name}!</>} labelledBy="turn-title">
      <p className="mb-1 text-sm text-zinc-600">
        Accept within{' '}
        {offer.player.offerExpiresAt && (
          <Countdown until={offer.player.offerExpiresAt} now={now} className="font-semibold text-zinc-900" />
        )}
        , or the turn goes to the next player.
      </p>
      {playingElsewhere && playingElsewhere.id !== offer.activity.id && (
        <p className="mt-2 rounded-lg bg-brand-soft px-3 py-2 text-sm text-zinc-800">
          You are playing {playingElsewhere.name}: accepting ends that play.
        </p>
      )}
      {error !== null && (
        <div className="mt-3">
          <ErrorMessage>{toUserMessage(error)}</ErrorMessage>
        </div>
      )}
      <div className="mt-5 flex flex-col gap-2">
        <Button className="py-3 text-base" disabled={busy} onClick={() => onAccept(offer.activity.id)}>
          Accept my turn
        </Button>
        <Button variant="secondary" disabled={busy} onClick={() => onSkip(offer.activity.id)}>
          Skip this turn
        </Button>
      </div>
    </Modal>
  )
}

/**
 * Vibrates once for each new offer (identified by activity and deadline), and alternates the tab title between
 * "Your turn!" and the arcade's name while the offer lasts. The title is restored when it ends.
 */
function useTurnAlert(offerKey: string | null, activityName: string | null) {
  const arcadeName = (useBranding().data ?? DEFAULT_BRANDING).name

  useEffect(() => {
    if (offerKey && 'vibrate' in navigator) navigator.vibrate([200, 100, 200])
  }, [offerKey])

  useEffect(() => {
    if (!offerKey) return
    let flash = true
    document.title = `Your turn! · ${activityName}`
    const id = window.setInterval(() => {
      flash = !flash
      document.title = flash ? `Your turn! · ${activityName}` : arcadeName
    }, 1000)
    return () => {
      window.clearInterval(id)
      document.title = arcadeName
    }
  }, [offerKey, activityName, arcadeName])
}
