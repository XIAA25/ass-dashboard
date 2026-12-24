import { toUserMessage } from '../api/errors'
import type { BoardActivity, QueuePlayer } from '../api/types'
import { Button, CaughtUpChip, ChevronRightIcon, ErrorMessage, PriorityChip } from '../components/ui'
import { formatDuration, secondsBetween } from '../lib/time'
import { fitLine } from './fitLine'
import { freeSeats, placeIn } from './places'
import { textWidth, useLineRoom } from './useLineRoom'

/**
 * One activity on the board (DESIGN.md, Board), always of the same height: its name, who plays, the queue on one line
 * and one action. The name is a button whose area covers the whole row, so tapping anywhere opens the queue; the action
 * lies on top of that area, not inside the button.
 */
export function ActivityRow({
  activity,
  me,
  now,
  disabled,
  error,
  onAction,
  onOpen,
}: {
  activity: BoardActivity
  me: number
  now: number
  /** The queues are closed or paused. */
  disabled: boolean
  error: unknown
  onAction: (action: 'join' | 'leave') => void
  onOpen: () => void
}) {
  const place = placeIn(activity, me)
  return (
    <article aria-label={activity.name} className="relative border-t border-border">
      <div className="-mx-2 flex items-center gap-2.5 rounded-lg px-2 py-[11px] transition-colors hover:bg-surface-2 sm:gap-5 sm:py-[13px]">
        <div className="flex min-w-0 flex-1 flex-col gap-1 sm:flex-row sm:items-center sm:gap-5">
          <div className="flex min-w-0 items-baseline gap-2 sm:w-[260px] sm:shrink-0 sm:flex-col sm:gap-0">
            <h2 className="flex max-w-[60%] min-w-0 shrink-0 items-center gap-[3px] text-[15px] tracking-normal sm:max-w-full">
              <button
                type="button"
                onClick={onOpen}
                className="truncate font-medium after:absolute after:inset-0"
              >
                {activity.name}
              </button>
              <ChevronRightIcon size={14} className="shrink-0 text-fg-subtle" />
            </h2>
            <PlayersLine activity={activity} me={me} now={now} />
          </div>
          <QueueLine waiting={activity.waiting} me={me} />
        </div>
        <span className="relative flex h-11 w-[42px] shrink-0 items-center justify-end">
          {/* One button for both, so it keeps the focus after a tap. */}
          {(place === null || place.kind === 'waiting') && (
            <Button
              variant={place ? 'text' : 'add'}
              aria-label={`${place ? 'Leave' : 'Join'} ${activity.name}`}
              disabled={disabled}
              onClick={() => onAction(place ? 'leave' : 'join')}
            >
              {place ? 'Leave' : 'Join'}
            </Button>
          )}
        </span>
      </div>
      {error !== null && (
        <div className="relative pb-3">
          <ErrorMessage>{toUserMessage(error)}</ErrorMessage>
        </div>
      )}
    </article>
  )
}

const CUT_NAME = 40
const PLAYER_GAP = 4

/** Who plays and for how long, who is offered a seat, and the seats that are free, in words. */
function PlayersLine({ activity, me, now }: { activity: BoardActivity; me: number; now: number }) {
  const [ref, room] = useLineRoom<HTMLDivElement>()
  const free = freeSeats(activity)
  const seats =
    free === 0 ? '' : activity.capacity === 1 ? 'Free' : `${free} ${free === 1 ? 'seat' : 'seats'} free`

  const players = [
    ...activity.playing.map((player) => ({
      player,
      state: player.playStartedAt ? formatDuration(secondsBetween(player.playStartedAt, now)) : '',
    })),
    ...activity.offered.map((player) => ({
      player,
      state: player.userId === me ? 'are up' : 'is up',
    })),
  ].map(({ player, state }) => ({ player, name: nameOf(player, me), state }))

  const { shown, hidden } = fitLine({
    entries: players.map(({ player, name, state }) => {
      const weight = player.userId === me ? 500 : 400
      const rest = textWidth(` ${state},`, weight)
      const whole = textWidth(name, weight)
      return { full: whole + rest, least: Math.min(whole, CUT_NAME) + rest }
    }),
    mine: players.findIndex(({ player }) => player.userId === me),
    room,
    gap: PLAYER_GAP,
    tail: textWidth(seats),
    more: (count) => textWidth(`+${count},`),
  })
  const parts = shown.length + (hidden > 0 ? 1 : 0) + (seats ? 1 : 0)
  const comma = (index: number) => (index < parts - 1 ? ',' : '')

  return (
    <div
      ref={ref}
      aria-label="Playing"
      role="group"
      className="timer flex h-[22px] min-w-0 flex-1 items-center gap-1 overflow-hidden text-sm whitespace-nowrap text-fg-subtle sm:w-full sm:flex-none"
    >
      {shown.map((index, position) => {
        const entry = players[index]
        if (!entry) return null
        return (
          <span
            key={entry.player.userId}
            className={`flex min-w-0 ${entry.player.userId === me ? 'shrink-0 font-medium text-fg' : ''}`}
          >
            <span className="truncate">{entry.name}</span>
            <span className="shrink-0 whitespace-pre">
              {' '}
              {entry.state}
              {comma(position)}
            </span>
          </span>
        )
      })}
      {hidden > 0 && (
        <span className="shrink-0">
          +{hidden}
          {comma(shown.length)}
        </span>
      )}
      {seats && <span className="shrink-0">{seats}</span>}
    </div>
  )
}

const QUEUE_GAP = 10
const PART_GAP = 5
// As wide as the labels are drawn (Chip): 7 px on each side of the word, and the arrow of "Caught up".
const chipWidth = (word: string, arrow: number) => textWidth(word, 500, 12) + 14 + arrow

/** Everyone waiting, on one line: position, name, label. */
function QueueLine({ waiting, me }: { waiting: QueuePlayer[]; me: number }) {
  const [ref, room] = useLineRoom<HTMLDivElement>()
  const { shown, hidden } = fitLine({
    entries: waiting.map((player, index) => {
      const weight = player.userId === me ? 500 : 400
      const name = textWidth(nameOf(player, me), weight)
      let rest = textWidth(String(index + 1), weight) + PART_GAP
      if (player.prioritized) rest += chipWidth('Priority', 0) + PART_GAP
      if (player.catchUps > 0) rest += chipWidth('Caught up', 13) + PART_GAP
      return { full: name + rest, least: Math.min(name, CUT_NAME) + rest }
    }),
    mine: waiting.findIndex((player) => player.userId === me),
    room,
    gap: QUEUE_GAP,
    more: (count) => textWidth(`+${count}`),
  })

  return (
    <div
      ref={ref}
      role="group"
      aria-label="Waiting"
      className="timer flex h-[22px] min-w-0 items-center gap-2.5 overflow-hidden text-sm whitespace-nowrap text-fg-subtle sm:flex-1"
    >
      {waiting.length === 0 && 'Nobody waiting'}
      {shown.map((index) => {
        const player = waiting[index]
        if (!player) return null
        const mine = player.userId === me
        return (
          <span
            key={player.userId}
            className={`flex min-w-0 items-center gap-[5px] ${mine ? 'shrink-0 font-medium text-fg' : ''}`}
          >
            <span className="shrink-0">{index + 1}</span>
            <span className="truncate">{nameOf(player, me)}</span>
            {player.prioritized && <PriorityChip />}
            {player.catchUps > 0 && <CaughtUpChip count={player.catchUps} />}
          </span>
        )
      })}
      {hidden > 0 && (
        <span className="shrink-0" title={`${hidden} more in this queue`}>
          +{hidden}
        </span>
      )}
    </div>
  )
}

function nameOf(player: QueuePlayer, me: number): string {
  return player.userId === me ? 'You' : player.username
}
