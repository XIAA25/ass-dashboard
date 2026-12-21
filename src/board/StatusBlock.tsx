import type { Board } from '../api/types'
import { Card } from '../components/ui'
import { mainPlace, placesOf, type Place } from './places'
import { Countdown, Elapsed } from './Timers'

/**
 * Where the logged-in player is, at the top of the board: always ONE place, large, and the other queues they are
 * in as small chips that scroll to their card (DESIGN.md, Status block). Same size with one queue or four.
 */
export function StatusBlock({ board, me, now }: { board: Board; me: number; now: number }) {
  const places = placesOf(board, me)
  const main = mainPlace(places)

  if (main === null) {
    return (
      <section aria-label="Your status">
        <Card className="flex flex-col gap-0.5">
          <h2 className="text-lg font-semibold">You're not in a queue yet</h2>
          <p className="text-[15px] text-fg-muted">Pick an activity below and join its queue.</p>
        </Card>
      </section>
    )
  }

  const others = places.filter((place) => place !== main)
  return (
    <section
      aria-label="Your status"
      className="flex flex-col gap-3 rounded-2xl bg-primary p-4 text-on-primary"
    >
      <div className="flex items-center gap-4">
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="truncate text-xs font-semibold tracking-[0.08em] uppercase opacity-80">
            {main.activity.name}
          </span>
          <MainLine place={main} />
        </div>
        <BigFigure place={main} now={now} />
      </div>
      {others.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-0.5 text-xs font-semibold opacity-80">Also</span>
          {others.map((place) => (
            <a
              key={place.activity.id}
              href={`#activity-${place.activity.id}`}
              className="inline-flex h-7 items-center rounded-full bg-on-primary/15 px-2.5 text-[13px] font-semibold text-on-primary hover:bg-on-primary/25"
            >
              {place.activity.name} {place.kind === 'waiting' ? `#${place.position}` : '· playing'}
            </a>
          ))}
        </div>
      )}
    </section>
  )
}

function MainLine({ place }: { place: Place }) {
  if (place.kind === 'offered') {
    return <span className="font-display text-[22px] leading-tight font-bold">It's your turn!</span>
  }
  if (place.kind === 'playing') {
    return <span className="font-display text-[22px] leading-tight font-bold">You're playing</span>
  }
  const ahead = place.position - 1
  return (
    <>
      <span className="font-display text-[22px] leading-tight font-bold">
        You're #{place.position} in line
      </span>
      <span className="text-[13px] opacity-85">
        {ahead === 0 ? "You're next" : `${ahead} ${ahead === 1 ? 'player' : 'players'} ahead of you`}
      </span>
    </>
  )
}

function BigFigure({ place, now }: { place: Place; now: number }) {
  const className = 'font-display text-4xl leading-none font-bold'
  if (place.kind === 'waiting') return <span className={`timer ${className}`}>#{place.position}</span>
  if (place.kind === 'playing' && place.player.playStartedAt) {
    return <Elapsed since={place.player.playStartedAt} now={now} className={className} />
  }
  if (place.kind === 'offered' && place.player.offerExpiresAt) {
    return <Countdown until={place.player.offerExpiresAt} now={now} className={className} />
  }
  return null
}
