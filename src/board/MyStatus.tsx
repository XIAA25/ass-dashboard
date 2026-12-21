import type { Board } from '../api/types'
import { Countdown, Elapsed } from './PlayerList'
import { placesOf } from './places'

/** Where the logged-in player is right now, at the top of the board, so nobody hunts for their queue. */
export function MyStatus({ board, me, now }: { board: Board; me: number; now: number }) {
  const places = placesOf(board, me)
  return (
    <section className="rounded-2xl bg-brand px-4 py-3 text-on-brand" aria-label="Your status">
      {places.length === 0 ? (
        <p className="text-sm font-medium">You are not in any queue. Join one below.</p>
      ) : (
        <ul className="flex flex-col gap-1 text-sm font-medium">
          {places.map((place) => (
            <li key={place.activity.id} className="flex flex-wrap items-center gap-x-2">
              {place.kind === 'playing' && (
                <>
                  Playing {place.activity.name}
                  {place.player.playStartedAt && (
                    <span className="opacity-90">
                      · <Elapsed since={place.player.playStartedAt} now={now} className="" />
                    </span>
                  )}
                </>
              )}
              {place.kind === 'offered' && (
                <>
                  Your turn on {place.activity.name}!
                  {place.player.offerExpiresAt && (
                    <Countdown until={place.player.offerExpiresAt} now={now} className="" />
                  )}
                </>
              )}
              {place.kind === 'waiting' && (
                <>
                  Waiting #{place.position} on {place.activity.name}
                </>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
