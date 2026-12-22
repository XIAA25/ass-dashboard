import type { ReactNode } from 'react'
import { useState } from 'react'
import type { AdminQueueAction } from '../api/board'
import { toUserMessage } from '../api/errors'
import type { BoardActivity, QueuePlayer } from '../api/types'
import { Avatar, Button, CaughtUpChip, ErrorMessage, PriorityChip, Sheet } from '../components/ui'
import { PlayerAdminActions } from './PlayerAdminActions'
import { actionFor, placeIn } from './places'
import { Countdown, Elapsed } from './Timers'

/**
 * The full queue of one activity (DESIGN.md, Queue sheet): who plays, who is offered a seat, everyone waiting.
 * Tapping a player shows their numbers: cycles tonight, forgiven cycles, catch-ups, skipped turns. These numbers
 * live here, never on the board. For the admin, a player's details also hold the admin actions on them, and a
 * button opens the player picker. "How is the order decided?" explains the fair queue with the K in use.
 */
export function QueueSheet({
  activity,
  me,
  now,
  open,
  busy,
  error,
  maxCatchUpCycles,
  onAction,
  onClose,
  admin,
}: {
  activity: BoardActivity
  me: number
  now: number
  open: boolean
  busy: boolean
  error: unknown
  /** The fair queue's maximum catch-up (K), from the board. */
  maxCatchUpCycles: number
  onAction: (action: 'join' | 'leave' | 'accept' | 'done') => void
  onClose: () => void
  /** The admin's part of the sheet; null for a player. */
  admin: {
    onAction: (action: AdminQueueAction, userId: number) => void
    onAdd: () => void
    /** The name of another activity the player is playing on, if any. */
    playsElsewhere: (userId: number) => string | null
  } | null
}) {
  const [selected, setSelected] = useState<number | null>(null)
  const action = actionFor(placeIn(activity, me))
  const toggle = (userId: number) => setSelected((current) => (current === userId ? null : userId))

  function adminActions(player: QueuePlayer) {
    const place = placeIn(activity, player.userId)
    if (!admin || !place) return null
    return (
      <PlayerAdminActions
        key={place.kind}
        place={place}
        playsElsewhere={admin.playsElsewhere(player.userId)}
        disabled={!open || busy}
        onAction={(adminAction) => admin.onAction(adminAction, player.userId)}
      />
    )
  }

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
          {admin && (
            <Button variant="secondary" disabled={!open || busy} onClick={admin.onAdd}>
              Add a player
            </Button>
          )}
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
              adminActions={adminActions(player)}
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
              adminActions={adminActions(player)}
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
                  adminActions={adminActions(player)}
                >
                  {player.prioritized && <PriorityChip />}
                  {player.catchUps > 0 && <CaughtUpChip count={player.catchUps} />}
                </PlayerEntry>
              </li>
            ))}
          </ol>
        </section>

        <details className="rounded-xl">
          <summary className="list-none text-[13px] font-semibold text-secondary-ink hover:underline">
            How is the order decided?
          </summary>
          <OrderRules maxCatchUpCycles={maxCatchUpCycles} />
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
  adminActions,
  children,
}: {
  player: QueuePlayer
  me: number
  position?: number
  expanded: boolean
  onToggle: () => void
  adminActions: ReactNode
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
      {expanded && (
        <>
          <PlayerDetails player={player} />
          {adminActions && <div className="px-2 pb-3">{adminActions}</div>}
        </>
      )}
    </div>
  )
}

/** A player's numbers tonight on this activity. */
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
    </div>
  )
}

/**
 * The fair queue in four lines, with the maximum catch-up in use. Forgiven cycles are presented as what they are
 * for the player: cycles counted as played, so lost (queue spec Q-D13).
 */
function OrderRules({ maxCatchUpCycles }: { maxCatchUpCycles: number }) {
  const cycles = (count: number) => (count === 1 ? 'one cycle' : `${count} cycles`)
  return (
    <ul className="mt-3 flex list-disc flex-col gap-2 pl-5 text-[13px] leading-relaxed text-fg-muted">
      <li>
        <strong className="font-semibold text-fg">Fewer cycles tonight on this game, earlier in line.</strong>{' '}
        Same number: first come, first served.
      </li>
      {maxCatchUpCycles > 0 ? (
        <>
          <li>
            <strong className="font-semibold text-fg">
              Behind the others? You catch up, but {cycles(maxCatchUpCycles)} at most.
            </strong>{' '}
            You're never counted more than {cycles(maxCatchUpCycles)} behind whoever has played this game the
            most tonight.
          </li>
          <li>
            <strong className="font-semibold text-fg">
              Anything further behind is forgiven: those cycles count as played, so they're lost.
            </strong>{' '}
            That way nobody arriving late takes several turns in a row.
          </li>
        </>
      ) : (
        <li>
          <strong className="font-semibold text-fg">You don't catch up.</strong> Any gap with whoever has
          played this game the most tonight is forgiven: those cycles count as played, so they're lost.
        </li>
      )}
      <li>
        <strong className="font-semibold text-fg">The admin can put someone first</strong> for their next
        turn.
      </li>
    </ul>
  )
}
