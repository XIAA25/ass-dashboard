import { useState } from 'react'
import type { AdminQueueAction } from '../api/board'
import { toUserMessage } from '../api/errors'
import { isBanned, type Board, type BoardActivity } from '../api/types'
import { useUsers } from '../api/users'
import { Avatar, Button, ErrorMessage, Sheet, Spinner, TextField } from '../components/ui'
import { hasFreeSeat, placeIn, placesOf, playingActivityOf } from './places'

/**
 * The admin picks someone to add to an activity (DESIGN.md, Player picker): every account that is not banned, with where they are
 * now. It takes the queue sheet's place; closing it goes back there.
 */
export function PlayerPickerSheet({
  board,
  activity,
  me,
  disabled,
  error,
  onAction,
  onClose,
}: {
  board: Board
  activity: BoardActivity
  me: number
  /** The queues are closed or paused, or an action is running. */
  disabled: boolean
  error: unknown
  onAction: (action: Extract<AdminQueueAction, 'add' | 'set-playing'>, userId: number) => void
  onClose: () => void
}) {
  const users = useUsers()
  const [search, setSearch] = useState('')
  const [picked, setPicked] = useState<number | null>(null)

  const wanted = search.trim().toLowerCase()
  const matches = (users.data ?? []).filter(
    (user) => !isBanned(user) && user.username.toLowerCase().includes(wanted),
  )
  // They may join by themselves while the picker is open: then there is nothing left to do here.
  const pickedUser = users.data?.find((user) => user.id === picked && placeIn(activity, user.id) === null)
  const freeSeat = hasFreeSeat(activity)
  const playsElsewhere = pickedUser && playingActivityOf(board, pickedUser.id)

  return (
    <Sheet
      title="Add a player"
      subtitle={activity.name}
      onClose={onClose}
      footer={
        <>
          {error !== null && <ErrorMessage>{toUserMessage(error)}</ErrorMessage>}
          <p className="text-[13px] text-fg-muted">
            {!freeSeat
              ? 'Every seat is taken: they can only join the queue.'
              : playsElsewhere
                ? `Set playing now ends ${pickedUser.username}'s play on ${playsElsewhere.name}.`
                : 'A seat is free.'}
          </p>
          <Button
            size="lg"
            disabled={disabled || !pickedUser}
            onClick={() => pickedUser && onAction('add', pickedUser.id)}
          >
            Add to the queue
          </Button>
          <Button
            variant="secondary"
            disabled={disabled || !pickedUser || !freeSeat}
            onClick={() => pickedUser && onAction('set-playing', pickedUser.id)}
          >
            Set playing now
          </Button>
        </>
      }
    >
      {/* A fixed height: the sheet does not shrink and grow while typing. */}
      <div className="flex h-[45dvh] flex-col gap-3">
        <TextField
          id="player-search"
          label="Find a player"
          type="search"
          autoComplete="off"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
        {users.isPending ? (
          <Spinner />
        ) : users.isError && !users.data ? (
          <ErrorMessage>{toUserMessage(users.error)}</ErrorMessage>
        ) : matches.length === 0 ? (
          <p className="py-2 text-[15px] text-fg-subtle">No player has that name.</p>
        ) : (
          <ul
            aria-label="Players"
            className="-mx-2 flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto px-2 py-1"
          >
            {matches.map((user) => {
              const isPicked = user.id === pickedUser?.id
              return (
                <li key={user.id}>
                  <button
                    type="button"
                    aria-pressed={isPicked}
                    disabled={placeIn(activity, user.id) !== null}
                    onClick={() => setPicked(user.id)}
                    className={`flex h-12 w-full items-center gap-2.5 rounded-xl px-2 text-left disabled:cursor-not-allowed disabled:opacity-60 ${
                      isPicked ? 'bg-secondary-soft' : 'enabled:hover:bg-surface-2'
                    }`}
                  >
                    <Avatar name={user.username} me={user.id === me} />
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="truncate text-[15px] font-medium">{user.username}</span>
                      <span className="truncate text-[13px] text-fg-subtle">
                        {whereabouts(board, activity, user.id)}
                      </span>
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </Sheet>
  )
}

/** Where a player is now: on this activity if they are, else what matters most elsewhere (playing first). */
function whereabouts(board: Board, activity: BoardActivity, userId: number): string {
  const places = placesOf(board, userId)
  const place =
    placeIn(activity, userId) ??
    places.find((candidate) => candidate.kind === 'playing') ??
    places.find((candidate) => candidate.kind === 'offered') ??
    places[0]
  if (!place) return 'Not in a queue'
  const here = place.activity.id === activity.id
  switch (place.kind) {
    case 'playing':
      return here ? 'Playing here' : `Playing ${place.activity.name}`
    case 'offered':
      return here ? 'Offered a turn here' : `Offered a turn on ${place.activity.name}`
    case 'waiting':
      return here
        ? `#${place.position} in line here`
        : `#${place.position} in line for ${place.activity.name}`
  }
}
