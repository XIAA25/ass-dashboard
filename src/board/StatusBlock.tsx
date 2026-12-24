import type { ReactNode } from 'react'
import type { Board, BoardActivity } from '../api/types'
import { Button } from '../components/ui'
import { formatDuration, secondsBetween } from '../lib/time'
import { mainPlace, placesOf, type Place } from './places'

/**
 * Where the player is, first on the page (DESIGN.md, Board): one place, always three lines, so nothing below it moves.
 * It is the page's title.
 */
export function StatusBlock({
  board,
  me,
  now,
  open,
  onDone,
}: {
  board: Board
  me: number
  now: number
  open: boolean
  onDone: (activityId: number) => void
}) {
  const place = mainPlace(placesOf(board, me))
  const { title, detail } = place ? statusOf(place, now) : notInAQueue(board, open)
  return (
    <section aria-label="Your status">
      <p className="h-5 truncate text-sm text-fg-subtle">{place?.activity.name}</p>
      <h1 className="timer text-3xl leading-tight tracking-[-0.03em]">{title}</h1>
      <p className="mt-0.5 min-h-5 text-sm text-fg-subtle">{detail}</p>
      {place?.kind === 'playing' && (
        <div className="mt-[18px]">
          <Button disabled={!open} onClick={() => onDone(place.activity.id)}>
            Done playing
          </Button>
        </div>
      )}
    </section>
  )
}

function notInAQueue(board: Board, open: boolean): { title: string; detail: ReactNode } {
  return {
    title: 'You’re not in a queue yet',
    detail: open && board.activities.length > 0 ? 'Join one, or more than one.' : null,
  }
}

function statusOf(place: Place, now: number): { title: string; detail: ReactNode } {
  switch (place.kind) {
    case 'offered':
      return {
        title: 'It’s your turn',
        detail: place.player.offerExpiresAt
          ? `${durationTo(now, place.player.offerExpiresAt)} left to accept`
          : null,
      }
    case 'playing':
      return {
        title: place.player.playStartedAt ? durationTo(place.player.playStartedAt, now) : 'Playing',
        detail: whoIsNext(place.activity),
      }
    case 'waiting':
      return {
        title: place.position === 1 ? 'You’re next' : `You’re #${place.position}`,
        detail: whoPlays(place.activity, now),
      }
  }
}

function whoIsNext(activity: BoardActivity): string {
  const next = activity.offered[0] ?? activity.waiting[0]
  return next ? `${next.username} is next` : 'Nobody is waiting'
}

/** Whoever has played the longest: most likely the next to stop. */
function whoPlays(activity: BoardActivity, now: number): ReactNode {
  const longest = [...activity.playing].sort((a, b) =>
    (a.playStartedAt ?? '').localeCompare(b.playStartedAt ?? ''),
  )[0]
  if (longest?.playStartedAt) {
    return (
      <span className="timer">
        {longest.username} has been playing for {durationTo(longest.playStartedAt, now)}
      </span>
    )
  }
  const offered = activity.offered[0]
  return offered ? `${offered.username} is up` : null
}

function durationTo(from: number | string, to: number | string): string {
  return formatDuration(secondsBetween(from, to))
}
