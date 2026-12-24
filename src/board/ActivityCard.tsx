import type { ReactNode } from 'react'
import { toUserMessage } from '../api/errors'
import type { BoardActivity, QueuePlayer } from '../api/types'
import {
  Avatar,
  Button,
  Section,
  CaughtUpChip,
  ChevronRightIcon,
  ErrorMessage,
  PriorityChip,
  SeatDots,
} from '../components/ui'
import { actionFor, placeIn } from './places'
import { Countdown, Elapsed } from './Timers'

const UP_NEXT_ROWS = 3

/**
 * One activity, in the fixed structure of DESIGN.md: title and seats, who plays, the next three in line in
 * reserved space, one button. The card does not grow as people join: the full queue opens in the queue sheet.
 */
export function ActivityCard({
  activity,
  me,
  currencyName,
  now,
  open,
  busy,
  error,
  onAction,
  onOpenDetails,
}: {
  activity: BoardActivity
  me: number
  /** Null for a player without the meta-game, who earns nothing. */
  currencyName: string | null
  now: number
  /** A session runs and the queues are not paused. */
  open: boolean
  busy: boolean
  error: unknown
  onAction: (action: 'join' | 'leave' | 'accept' | 'done') => void
  onOpenDetails: () => void
}) {
  const place = placeIn(activity, me)
  const action = actionFor(place)
  const taken = activity.playing.length + activity.offered.length
  const next = activity.waiting.slice(0, UP_NEXT_ROWS)

  return (
    <article id={`activity-${activity.id}`} aria-label={activity.name} className="scroll-mt-24">
      <Section className={`flex h-full flex-col gap-4 ${place ? 'border-secondary/40' : ''}`}>
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 flex-col">
            <button
              type="button"
              onClick={onOpenDetails}
              className="-m-1 flex min-w-0 items-center gap-1 rounded-lg p-1 text-left hover:text-secondary-ink"
            >
              <h2 className="truncate text-lg font-medium">{activity.name}</h2>
              <ChevronRightIcon size={16} className="shrink-0 text-fg-subtle" />
            </button>
            {currencyName !== null && activity.coinsPerCycle > 0 && (
              <p className="truncate text-[13px] text-fg-subtle">
                {activity.coinsPerCycle.toLocaleString()} {currencyName} per cycle
              </p>
            )}
          </div>
          <SeatDots taken={taken} capacity={activity.capacity} />
        </div>

        <section aria-label="Playing" className="flex flex-col gap-2">
          <span className="label">Playing</span>
          {taken === 0 && (
            <p className="flex h-8 items-center text-[15px] text-fg-subtle">No one is playing</p>
          )}
          {activity.playing.map((player) => (
            <PlayerRow key={player.userId} player={player} me={me}>
              {player.playStartedAt && (
                <Elapsed since={player.playStartedAt} now={now} className="text-fg-muted" />
              )}
            </PlayerRow>
          ))}
          {activity.offered.map((player) => (
            <PlayerRow key={player.userId} player={player} me={me}>
              <span className="text-[13px] text-fg-subtle">
                Offered ·{' '}
                {player.offerExpiresAt && (
                  <Countdown until={player.offerExpiresAt} now={now} className="text-fg-muted" />
                )}
              </span>
            </PlayerRow>
          ))}
        </section>

        <section aria-label="Up next" className="mt-auto flex flex-col gap-1">
          <div className="flex items-center justify-between">
            <span className="label">
              Up next{activity.waiting.length > 0 && ` · ${activity.waiting.length} waiting`}
            </span>
            <button
              type="button"
              onClick={onOpenDetails}
              className="rounded-md text-[13px] font-medium text-secondary-ink hover:underline"
            >
              See all
            </button>
          </div>
          <ol className="flex flex-col">
            {Array.from({ length: UP_NEXT_ROWS }, (_, index) => {
              const player = next[index]
              if (!player) {
                // Reserved space: the card keeps its height as people join and leave.
                return (
                  <li
                    key={`empty-${index}`}
                    aria-hidden="true"
                    className="flex h-9 items-center px-2 text-[15px] text-fg-subtle"
                  >
                    {index === 0 && activity.waiting.length === 0 ? 'Nobody is waiting' : ''}
                  </li>
                )
              }
              const mine = player.userId === me
              return (
                <li
                  key={player.userId}
                  className={`-mx-0 flex h-9 items-center gap-2.5 rounded-lg px-2 ${mine ? 'bg-secondary-soft' : ''}`}
                >
                  <span className="timer w-4 text-[13px] text-fg-subtle">{index + 1}</span>
                  <span
                    className={`min-w-0 flex-1 truncate text-[15px] ${mine ? 'font-medium' : 'font-medium'}`}
                  >
                    {player.username}
                    {mine && <span className="font-medium text-fg-subtle"> (you)</span>}
                  </span>
                  {player.prioritized && <PriorityChip />}
                  {player.catchUps > 0 && <CaughtUpChip count={player.catchUps} />}
                </li>
              )
            })}
          </ol>
        </section>

        <div className="flex flex-col gap-2">
          {error !== null && <ErrorMessage>{toUserMessage(error)}</ErrorMessage>}
          <Button
            variant={action.variant}
            disabled={!open || busy}
            onClick={() => onAction(action.action)}
            className="w-full"
          >
            {action.label}
          </Button>
        </div>
      </Section>
    </article>
  )
}

function PlayerRow({ player, me, children }: { player: QueuePlayer; me: number; children: ReactNode }) {
  const mine = player.userId === me
  return (
    <div className="flex h-8 items-center gap-2.5">
      <Avatar name={player.username} me={mine} />
      <span className={`min-w-0 flex-1 truncate text-[15px] ${mine ? 'font-medium' : 'font-medium'}`}>
        {player.username}
        {mine && <span className="font-medium text-fg-subtle"> (you)</span>}
      </span>
      {children}
    </div>
  )
}
