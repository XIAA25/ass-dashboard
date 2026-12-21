import type { ReactNode } from 'react'
import { useState } from 'react'
import { toUserMessage } from '../api/errors'
import type { BoardActivity, QueuePlayer } from '../api/types'
import { Avatar, Button, CaughtUpChip, ErrorMessage, PriorityChip, Sheet } from '../components/ui'
import { actionFor, placeIn } from './places'
import { Countdown, Elapsed } from './Timers'

/**
 * The full queue of one activity (DESIGN.md, Queue sheet): who plays, who is offered a seat, everyone waiting.
 * Tapping a player shows their details: cycles tonight, forgiven cycles, catch-ups, skipped turns, and why they
 * are where they are. These numbers live here, never on the board.
 */
export function QueueSheet({
  activity,
  me,
  now,
  open,
  busy,
  error,
  onAction,
  onClose,
}: {
  activity: BoardActivity
  me: number
  now: number
  open: boolean
  busy: boolean
  error: unknown
  onAction: (action: 'join' | 'leave' | 'accept' | 'done') => void
  onClose: () => void
}) {
  const [selected, setSelected] = useState<number | null>(null)
  const action = actionFor(placeIn(activity, me))
  const toggle = (userId: number) => setSelected((current) => (current === userId ? null : userId))

  return (
    <Sheet
      title={activity.name}
      subtitle={`${activity.capacity} ${activity.capacity === 1 ? 'seat' : 'seats'} · ${activity.playing.length} playing · ${activity.waiting.length} waiting`}
      onClose={onClose}
      footer={
        <>
          {error !== null && <ErrorMessage>{toUserMessage(error)}</ErrorMessage>}
          <Button
            variant={action.variant}
            size="lg"
            disabled={!open || busy}
            onClick={() => onAction(action.action)}
          >
            {action.label}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-5 pb-2">
        <section aria-label="Playing" className="flex flex-col gap-1">
          <span className="label">Playing</span>
          {activity.playing.length + activity.offered.length === 0 && (
            <p className="py-2 text-[15px] text-fg-subtle">No one is playing</p>
          )}
          {activity.playing.map((player) => (
            <PlayerEntry
              key={player.userId}
              player={player}
              me={me}
              expanded={selected === player.userId}
              onToggle={() => toggle(player.userId)}
            >
              {player.playStartedAt && (
                <Elapsed since={player.playStartedAt} now={now} className="text-fg-muted" />
              )}
            </PlayerEntry>
          ))}
          {activity.offered.map((player) => (
            <PlayerEntry
              key={player.userId}
              player={player}
              me={me}
              expanded={selected === player.userId}
              onToggle={() => toggle(player.userId)}
            >
              <span className="text-[13px] text-fg-subtle">
                Offered ·{' '}
                {player.offerExpiresAt && (
                  <Countdown until={player.offerExpiresAt} now={now} className="text-fg-muted" />
                )}
              </span>
            </PlayerEntry>
          ))}
        </section>

        <section aria-label="Waiting" className="flex flex-col gap-1">
          <span className="label">Waiting</span>
          {activity.waiting.length === 0 && (
            <p className="py-2 text-[15px] text-fg-subtle">Nobody is waiting</p>
          )}
          <ol className="flex flex-col gap-1">
            {activity.waiting.map((player, index) => (
              <li key={player.userId}>
                <PlayerEntry
                  player={player}
                  me={me}
                  position={index + 1}
                  expanded={selected === player.userId}
                  onToggle={() => toggle(player.userId)}
                >
                  {player.prioritized && <PriorityChip />}
                  {player.catchUps > 0 && <CaughtUpChip count={player.catchUps} />}
                </PlayerEntry>
              </li>
            ))}
          </ol>
        </section>

        <details className="group rounded-xl text-[15px]">
          <summary className="list-none text-[13px] font-semibold text-secondary-ink hover:underline">
            How is the order decided?
          </summary>
          <p className="mt-2 text-[13px] leading-relaxed text-fg-muted">
            Players who have played less tonight go first; with the same count, first come, first served.
            Someone who arrives far behind the event's pace has part of the gap forgiven, so they catch up for
            a turn instead of taking many in a row. The admin can also move someone to the front for their
            next turn.
          </p>
        </details>
      </div>
    </Sheet>
  )
}

/** A player row that opens their details. */
function PlayerEntry({
  player,
  me,
  position,
  expanded,
  onToggle,
  children,
}: {
  player: QueuePlayer
  me: number
  position?: number
  expanded: boolean
  onToggle: () => void
  children?: ReactNode
}) {
  const mine = player.userId === me
  return (
    <div className={`-mx-2 rounded-2xl ${expanded ? 'bg-secondary-soft' : ''}`}>
      <button
        type="button"
        aria-expanded={expanded}
        onClick={onToggle}
        className={`flex h-11 w-full items-center gap-2.5 rounded-xl px-2 text-left ${expanded ? '' : 'hover:bg-surface-2'}`}
      >
        {position !== undefined ? (
          <span className="timer w-4 text-[13px] text-fg-subtle">{position}</span>
        ) : (
          <Avatar name={player.username} me={mine} />
        )}
        <span className={`min-w-0 flex-1 truncate text-[15px] ${mine ? 'font-semibold' : 'font-medium'}`}>
          {player.username}
          {mine && <span className="font-medium text-fg-subtle"> (you)</span>}
        </span>
        {children}
      </button>
      {expanded && <PlayerDetails player={player} />}
    </div>
  )
}

/** A player's numbers tonight on this activity, and one sentence saying what they mean. */
function PlayerDetails({ player }: { player: QueuePlayer }) {
  const stats = [
    { label: player.cycles === 1 ? 'cycle tonight' : 'cycles tonight', value: player.cycles },
    { label: 'forgiven', value: player.forgivenCycles },
    { label: player.catchUps === 1 ? 'catch-up' : 'catch-ups', value: player.catchUps },
    { label: 'skipped', value: player.skipCount },
  ]
  return (
    <div className="flex flex-col gap-3 px-2 pt-1 pb-3" aria-label={`${player.username}'s details`}>
      <div className="grid grid-cols-4 gap-2">
        {stats.map((stat) => (
          <div
            key={stat.label}
            className="flex flex-col items-center gap-0.5 rounded-xl bg-surface px-1 py-2.5"
          >
            <span className="timer text-xl font-bold">{stat.value}</span>
            <span className="text-center text-[11px] leading-tight text-fg-subtle">{stat.label}</span>
          </div>
        ))}
      </div>
      <p className="text-[13px] leading-relaxed text-fg-muted">{explanation(player)}</p>
    </div>
  )
}

function explanation(player: QueuePlayer): string {
  const sentences: string[] = []
  if (player.forgivenCycles > 0) {
    sentences.push(
      `${player.username} arrived far behind the event's pace, so ${player.forgivenCycles} ${player.forgivenCycles === 1 ? 'cycle was' : 'cycles were'} forgiven.`,
    )
  }
  if (player.catchUps > 0) {
    sentences.push(
      `They went ahead of someone ${player.catchUps === 1 ? 'once' : `${player.catchUps} times`} for having played less.`,
    )
  }
  if (player.prioritized) sentences.push('The admin moved them to the front for their next turn.')
  if (sentences.length === 0) {
    sentences.push(`${player.username} takes turns in the usual order: fewer cycles first, then first come.`)
  }
  return sentences.join(' ')
}
