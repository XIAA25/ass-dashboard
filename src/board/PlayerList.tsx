import type { ReactNode } from 'react'
import type { QueuePlayer } from '../api/types'
import { formatDuration, secondsBetween } from '../lib/time'

/** Small labels next to a waiting player: why they are where they are in the queue. */
export function FairnessBadges({ player }: { player: QueuePlayer }) {
  return (
    <span className="flex flex-wrap items-center gap-1">
      <Badge title="Cycles played on this activity tonight">
        {player.cycles} {player.cycles === 1 ? 'cycle' : 'cycles'}
      </Badge>
      {player.forgivenCycles > 0 && (
        <Badge title="Cycles added because they joined far behind the evening's pace">
          +{player.forgivenCycles} forgiven
        </Badge>
      )}
      {player.catchUps > 0 && (
        <Badge title="Times they joined ahead of someone because they had played less">
          {player.catchUps} {player.catchUps === 1 ? 'catch-up' : 'catch-ups'}
        </Badge>
      )}
      {player.skipCount > 0 && (
        <Badge title="Turns skipped since their last play">{player.skipCount} skipped</Badge>
      )}
      {player.prioritized && (
        <span
          className="rounded-full bg-brand px-2 py-0.5 text-xs font-semibold text-on-brand"
          title="Moved to the front by the admin"
        >
          Priority
        </span>
      )}
    </span>
  )
}

function Badge({ children, title }: { children: ReactNode; title: string }) {
  return (
    <span title={title} className="rounded-full bg-zinc-100 px-2 py-0.5 text-xs text-zinc-700">
      {children}
    </span>
  )
}

/** The player's name, marked when it is the logged-in user. */
export function PlayerName({ player, me }: { player: QueuePlayer; me: number }) {
  return (
    <span className="font-medium">
      {player.username}
      {player.userId === me && <span className="ml-1 text-xs font-semibold text-brand-strong">(you)</span>}
    </span>
  )
}

// Timers take their colour from the caller: grey on a card, `text-on-brand` on a brand-coloured surface.
const TIMER = 'font-mono text-sm tabular-nums'

export function Elapsed({
  since,
  now,
  className = 'text-zinc-600',
}: {
  since: string
  now: number
  className?: string
}) {
  return <span className={`${TIMER} ${className}`}>{formatDuration(secondsBetween(since, now))}</span>
}

export function Countdown({
  until,
  now,
  className = 'text-zinc-600',
}: {
  until: string
  now: number
  className?: string
}) {
  const left = secondsBetween(now, until)
  return (
    <span className={`${TIMER} ${className}`}>{left > 0 ? `${formatDuration(left)} left` : 'expiring…'}</span>
  )
}
