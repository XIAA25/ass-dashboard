import { useId, useState, type ReactNode } from 'react'
import type { AdminQueueAction } from '../api/board'
import { toUserMessage } from '../api/errors'
import type { BoardActivity, QueuePlayer } from '../api/types'
import { Button, CaughtUpChip, ErrorMessage, Popup, PriorityChip } from '../components/ui'
import { formatDuration, secondsBetween } from '../lib/time'
import { PlayerAdminActions } from './PlayerAdminActions'
import { actionFor, placeIn } from './places'

/**
 * The full queue of one activity (DESIGN.md, A queue): who plays, who is offered a seat, everyone waiting. Tapping a
 * player shows their numbers tonight, which are never on the board; for the admin, also what they can do with them.
 */
export function QueuePopup({
  activity,
  me,
  now,
  open,
  busy,
  error,
  currencyName,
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
  /** What a cycle pays in; null for a player who doesn't take part in the meta-game. */
  currencyName: string | null
  /** The fair queue's maximum catch-up (K), from the board. */
  maxCatchUpCycles: number
  onAction: (action: 'join' | 'leave' | 'accept' | 'done') => void
  onClose: () => void
  /** The admin's part; null for a player. */
  admin: {
    onAction: (action: AdminQueueAction, userId: number) => void
    onAdd: () => void
    /** The name of another activity the player is playing on, if any. */
    playsElsewhere: (userId: number) => string | null
  } | null
}) {
  const [selected, setSelected] = useState<number | null>(null)
  const [explaining, setExplaining] = useState(false)
  const rulesId = useId()
  const action = actionFor(placeIn(activity, me))
  const { capacity, waiting, playing, offered, coinsPerCycle } = activity
  const facts = [`${capacity} ${capacity === 1 ? 'seat' : 'seats'}`, `${waiting.length} waiting`]
  if (currencyName !== null && coinsPerCycle > 0) {
    facts.push(`${coinsPerCycle.toLocaleString()} ${currencyName} per cycle`)
  }

  const entry = (player: QueuePlayer, content: { position?: number; labels?: ReactNode; time?: string }) => {
    const place = admin && placeIn(activity, player.userId)
    return (
      <PlayerEntry
        key={player.userId}
        player={player}
        me={me}
        expanded={selected === player.userId}
        onToggle={() => setSelected((current) => (current === player.userId ? null : player.userId))}
        adminActions={
          admin &&
          place && (
            <PlayerAdminActions
              key={place.kind}
              place={place}
              playsElsewhere={admin.playsElsewhere(player.userId)}
              disabled={!open || busy}
              onAction={(adminAction) => admin.onAction(adminAction, player.userId)}
            />
          )
        }
        {...content}
      />
    )
  }

  return (
    <Popup
      title={activity.name}
      detail={facts.join(', ')}
      onClose={onClose}
      actions={
        <>
          <Button variant={action.variant} disabled={!open || busy} onClick={() => onAction(action.action)}>
            {action.label}
          </Button>
          {admin && (
            <Button variant="text" disabled={!open || busy} onClick={admin.onAdd}>
              Add a player
            </Button>
          )}
        </>
      }
    >
      <section aria-label="Playing" className="mt-5">
        <h3 className={GROUP}>Playing</h3>
        {playing.length + offered.length === 0 && <p className={EMPTY}>Nobody is playing</p>}
        <ul>
          {playing.map((player) =>
            entry(player, {
              time: player.playStartedAt
                ? formatDuration(secondsBetween(player.playStartedAt, now))
                : undefined,
            }),
          )}
          {offered.map((player) =>
            entry(player, {
              time: player.offerExpiresAt
                ? `up, ${formatDuration(secondsBetween(now, player.offerExpiresAt))} left`
                : 'up',
            }),
          )}
        </ul>
      </section>
      <section aria-label="Waiting" className="mt-5">
        <h3 className={GROUP}>Waiting</h3>
        {waiting.length === 0 && <p className={EMPTY}>Nobody is waiting</p>}
        <ol>
          {waiting.map((player, index) =>
            entry(player, {
              position: index + 1,
              labels: (
                <>
                  {player.prioritized && <PriorityChip />}
                  {player.catchUps > 0 && <CaughtUpChip count={player.catchUps} />}
                </>
              ),
            }),
          )}
        </ol>
      </section>
      <button
        type="button"
        aria-expanded={explaining}
        aria-controls={explaining ? rulesId : undefined}
        onClick={() => setExplaining((was) => !was)}
        className="mt-3 inline-flex h-11 items-center rounded-md text-sm text-fg-subtle underline underline-offset-3 hover:text-fg"
      >
        How is the order decided?
      </button>
      {explaining && <OrderRules id={rulesId} maxCatchUpCycles={maxCatchUpCycles} />}
      {error !== null && (
        <div className="mt-4">
          <ErrorMessage>{toUserMessage(error)}</ErrorMessage>
        </div>
      )}
    </Popup>
  )
}

const GROUP = 'mb-1 text-[13px] font-normal tracking-normal text-fg-subtle'
const EMPTY = 'flex h-11 items-center text-[15px] text-fg-subtle'

/** One player: tapping them opens their numbers under it. */
function PlayerEntry({
  player,
  me,
  position,
  labels,
  time,
  expanded,
  onToggle,
  adminActions,
}: {
  player: QueuePlayer
  me: number
  position?: number
  labels?: ReactNode
  time?: string
  expanded: boolean
  onToggle: () => void
  adminActions: ReactNode
}) {
  const mine = player.userId === me
  return (
    <li>
      <button
        type="button"
        aria-expanded={expanded}
        onClick={onToggle}
        className="-mx-2 flex min-h-11 w-[calc(100%+16px)] items-center gap-2 rounded-lg px-2 text-left text-[15px] hover:bg-surface-2"
      >
        {position !== undefined && (
          <span className="timer min-w-2.5 shrink-0 text-sm text-fg-subtle">{position}</span>
        )}
        <span className={`min-w-0 wrap-break-word ${mine ? 'font-medium' : ''}`}>
          {mine ? 'You' : player.username}
        </span>
        {labels}
        {time && <span className="timer ml-auto shrink-0 text-sm text-fg-subtle">{time}</span>}
      </button>
      {expanded && (
        <div className="flex flex-col gap-1 pb-2" aria-label={`${player.username}'s details`} role="group">
          <PlayerNumbers player={player} />
          {adminActions}
        </div>
      )}
    </li>
  )
}

/** A player's numbers tonight on this activity: numbers only, no sentence. */
function PlayerNumbers({ player }: { player: QueuePlayer }) {
  return (
    <ul className="timer flex flex-wrap gap-x-5 gap-y-1 text-[13px] text-fg-subtle">
      <li>
        {player.cycles} {player.cycles === 1 ? 'cycle' : 'cycles'} tonight
      </li>
      <li>{player.forgivenCycles} forgiven</li>
      <li>
        {player.catchUps} {player.catchUps === 1 ? 'catch-up' : 'catch-ups'}
      </li>
      <li>{player.skipCount} skipped</li>
    </ul>
  )
}

/**
 * The fair queue in four lines, with the maximum catch-up in use. Forgiven cycles are presented as what they are
 * for the player: cycles counted as played, so lost (queue spec Q-D13).
 */
function OrderRules({ id, maxCatchUpCycles }: { id: string; maxCatchUpCycles: number }) {
  const cycles = (count: number) => (count === 1 ? 'one cycle' : `${count} cycles`)
  return (
    <ul id={id} className="mt-1 flex list-disc flex-col gap-2 pl-4 text-[13px] leading-relaxed text-fg-muted">
      <li>
        <strong className="font-medium text-fg">Fewer cycles tonight on this game, earlier in line.</strong>{' '}
        Same number: first come, first served.
      </li>
      {maxCatchUpCycles > 0 ? (
        <>
          <li>
            <strong className="font-medium text-fg">
              Behind the others? You catch up, but {cycles(maxCatchUpCycles)} at most.
            </strong>{' '}
            You’re never counted more than {cycles(maxCatchUpCycles)} behind whoever has played this game the
            most tonight.
          </li>
          <li>
            <strong className="font-medium text-fg">
              Anything further behind is forgiven: those cycles count as played, so they’re lost.
            </strong>{' '}
            That way nobody arriving late takes several turns in a row.
          </li>
        </>
      ) : (
        <li>
          <strong className="font-medium text-fg">You don’t catch up.</strong> Any gap with whoever has played
          this game the most tonight is forgiven: those cycles count as played, so they’re lost.
        </li>
      )}
      <li>
        <strong className="font-medium text-fg">The admin can put someone first</strong> for their next turn.
      </li>
    </ul>
  )
}
