import { useState } from 'react'
import type { AdminQueueAction } from '../api/board'
import { Button } from '../components/ui'
import { hasFreeSeat, type Place } from './places'

/**
 * What the admin can do with a player in the queue sheet (DESIGN.md, Queue sheet). Only actions the backend would
 * accept now are shown. Removing someone asks first and names them: the list moves as the board is read, so the
 * wrong row is easily tapped. Give it a `key` with the player's state, so a question never outlives it (a waiting
 * player who starts playing meanwhile).
 */
export function PlayerAdminActions({
  place,
  playsElsewhere,
  disabled,
  onAction,
}: {
  place: Place
  /** The other activity the player is playing on, if any: setting them playing here ends that play. */
  playsElsewhere: string | null
  disabled: boolean
  onAction: (action: AdminQueueAction) => void
}) {
  const [confirming, setConfirming] = useState(false)
  const name = place.player.username
  const playing = place.kind === 'playing'

  if (confirming) {
    return (
      <div key="confirm" role="group" aria-label={`Confirm for ${name}`} className="flex flex-col gap-2">
        <p className="text-[15px] font-medium">
          {playing
            ? `End ${name}'s play? Their seat goes to the next player.`
            : `Remove ${name} from the queue? They lose their place.`}
        </p>
        <div className="flex flex-wrap gap-x-6">
          <Button
            variant="danger"
            disabled={disabled}
            onClick={() => {
              setConfirming(false)
              onAction('kick')
            }}
          >
            {playing ? 'End their play' : 'Remove'}
          </Button>
          {/* The focus goes to the harmless choice: the button that had it is gone. */}
          <Button variant="ghost" autoFocus onClick={() => setConfirming(false)}>
            Cancel
          </Button>
        </div>
      </div>
    )
  }

  // A free seat goes to the first waiting player at once, so a waiting player can only be set playing when
  // everyone in front holds an offer elsewhere. An offered player already has their seat.
  const canPlay = place.kind === 'offered' || (place.kind === 'waiting' && hasFreeSeat(place.activity))
  return (
    <div key="actions" role="group" aria-label={`Admin actions for ${name}`} className="flex flex-col gap-2">
      <div className="flex flex-wrap gap-x-6">
        {place.kind === 'waiting' && !place.player.prioritized && (
          <Button variant="secondary" disabled={disabled} onClick={() => onAction('prioritize')}>
            Put first
          </Button>
        )}
        {canPlay && (
          <Button variant="secondary" disabled={disabled} onClick={() => onAction('set-playing')}>
            Set playing
          </Button>
        )}
        <Button variant="danger" disabled={disabled} onClick={() => setConfirming(true)}>
          {playing ? 'End their play' : 'Remove from the queue'}
        </Button>
      </div>
      {canPlay && playsElsewhere && (
        <p className="text-[13px] text-fg-muted">Set playing ends their play on {playsElsewhere}.</p>
      )}
    </div>
  )
}
