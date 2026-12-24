import type { Board, BoardActivity, QueuePlayer } from '../api/types'

/** Where a player is on one activity. A player is in an activity's queue at most once. */
export type Place =
  | { kind: 'playing'; activity: BoardActivity; player: QueuePlayer }
  | { kind: 'offered'; activity: BoardActivity; player: QueuePlayer }
  | { kind: 'waiting'; activity: BoardActivity; player: QueuePlayer; position: number }

export function placeIn(activity: BoardActivity, userId: number): Place | null {
  const playing = activity.playing.find((player) => player.userId === userId)
  if (playing) return { kind: 'playing', activity, player: playing }
  const offered = activity.offered.find((player) => player.userId === userId)
  if (offered) return { kind: 'offered', activity, player: offered }
  const index = activity.waiting.findIndex((player) => player.userId === userId)
  if (index >= 0) return { kind: 'waiting', activity, player: activity.waiting[index], position: index + 1 }
  return null
}

/** Every queue the player is in, in board order (the player's own order of the activities). */
export function placesOf(board: Board, userId: number): Place[] {
  return board.activities
    .map((activity) => placeIn(activity, userId))
    .filter((place): place is Place => place !== null)
}

/** The player's turn offer, if any. The backend gives a player at most one at a time. */
export function offerOf(board: Board, userId: number): Extract<Place, { kind: 'offered' }> | null {
  const offer = placesOf(board, userId).find((place) => place.kind === 'offered')
  return offer?.kind === 'offered' ? offer : null
}

/** The activity the player is playing, if any (at most one). */
export function playingActivityOf(board: Board, userId: number): BoardActivity | null {
  return placesOf(board, userId).find((place) => place.kind === 'playing')?.activity ?? null
}

/** How many seats are neither played on nor offered to someone. Never below 0: the admin may have lowered the seats. */
export function freeSeats(activity: BoardActivity): number {
  return Math.max(0, activity.capacity - activity.playing.length - activity.offered.length)
}

export function hasFreeSeat(activity: BoardActivity): boolean {
  return freeSeats(activity) > 0
}

/** Whether queue actions are possible: a session runs and the queues are not paused. */
export function queuesOpen(board: Board): boolean {
  return board.session !== null && board.pausedSince === null
}

/**
 * The one place the status block shows (DESIGN.md): a turn offer first, then the activity being played, then the
 * best place in line. In the others, the player finds themself in the rows.
 */
export function mainPlace(places: Place[]): Place | null {
  return (
    places.find((place) => place.kind === 'offered') ??
    places.find((place) => place.kind === 'playing') ??
    places
      .filter((place): place is Extract<Place, { kind: 'waiting' }> => place.kind === 'waiting')
      .sort((a, b) => a.position - b.position)[0] ??
    null
  )
}

/** The one action the queue popup offers in the player's state on that activity. */
export function actionFor(place: Place | null): {
  action: 'join' | 'leave' | 'accept' | 'done'
  label: string
  variant: 'primary' | 'text'
} {
  switch (place?.kind) {
    case 'waiting':
      return { action: 'leave', label: 'Leave the queue', variant: 'text' }
    case 'offered':
      return { action: 'accept', label: 'Accept my turn', variant: 'primary' }
    case 'playing':
      return { action: 'done', label: 'Done playing', variant: 'primary' }
    default:
      return { action: 'join', label: 'Join the queue', variant: 'primary' }
  }
}
