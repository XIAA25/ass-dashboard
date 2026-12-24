import { useState } from 'react'
import type { AdminQueueAction } from '../api/board'
import { toUserMessage } from '../api/errors'
import { isBanned, type Board, type BoardActivity } from '../api/types'
import { useUsers } from '../api/users'
import { Button, ChoiceRow, ErrorMessage, Popup, SearchField, Spinner } from '../components/ui'
import { hasFreeSeat, placeIn, placesOf, playingActivityOf } from './places'

/**
 * The admin picks someone to add to an activity (DESIGN.md, Player picker): every account that is not banned, with where they are
 * now. It takes the queue popup's place; closing it goes back there.
 */
export function PlayerPickerPopup({
  board,
  activity,
  disabled,
  error,
  onAction,
  onClose,
}: {
  board: Board
  activity: BoardActivity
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
    <Popup
      title="Add a player"
      detail={activity.name}
      onClose={onClose}
      actions={
        <>
          <Button
            disabled={disabled || !pickedUser}
            onClick={() => pickedUser && onAction('add', pickedUser.id)}
          >
            Add to the queue
          </Button>
          <Button
            variant="text"
            disabled={disabled || !pickedUser || !freeSeat}
            onClick={() => pickedUser && onAction('set-playing', pickedUser.id)}
          >
            Set playing now
          </Button>
        </>
      }
    >
      <div className="mt-2">
        <SearchField label="Find a player" placeholder="Search" value={search} onChange={setSearch} />
      </div>
      {/* A fixed height: the popup does not shrink and grow while typing. */}
      <div className="-mx-2 h-[40dvh] max-h-80 overflow-x-hidden overflow-y-auto px-2">
        {users.isPending ? (
          <Spinner />
        ) : users.isError && !users.data ? (
          <ErrorMessage>{toUserMessage(users.error)}</ErrorMessage>
        ) : matches.length === 0 ? (
          <p className="py-2 text-[15px] text-fg-subtle">No player has that name.</p>
        ) : (
          <ul aria-label="Players">
            {matches.map((user) => (
              <li key={user.id}>
                <ChoiceRow
                  checked={user.id === pickedUser?.id}
                  detail={whereabouts(board, activity, user.id)}
                  disabled={placeIn(activity, user.id) !== null}
                  onSelect={() => setPicked(user.id)}
                >
                  {user.username}
                </ChoiceRow>
              </li>
            ))}
          </ul>
        )}
      </div>
      <p className="mt-4 min-h-5 text-[13px] text-fg-subtle">
        {!freeSeat
          ? 'Every seat is taken: they can only join the queue.'
          : playsElsewhere
            ? `Set playing now ends ${pickedUser.username}’s play on ${playsElsewhere.name}.`
            : 'A seat is free.'}
      </p>
      {error !== null && <ErrorMessage>{toUserMessage(error)}</ErrorMessage>}
    </Popup>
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
