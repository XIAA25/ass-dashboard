import type { components } from './schema'

type Schemas = components['schemas']

/**
 * Makes every property of a generated DTO required.
 *
 * The generated types mark every field optional, because the backend's Java records produce no OpenAPI
 * `required` list, not because the fields can be missing. Only apply it to DTOs whose fields the backend always
 * fills; a field that really can be null keeps `| null` explicitly.
 */
type AllRequired<T> = { [K in keyof T]-?: NonNullable<T[K]> }

export type User = AllRequired<Schemas['UserDto']>

/** `logoUrl` is null when the arcade has no logo. */
export type Branding = AllRequired<Omit<Schemas['BrandingDto'], 'logoUrl'>> & { logoUrl: string | null }

export function isAdmin(user: User): boolean {
  return user.role === 'ADMIN'
}

/** A player in a queue. `playStartedAt` is set while playing, `offerExpiresAt` while holding a turn offer. */
export type QueuePlayer = AllRequired<Omit<Schemas['QueuePlayerDto'], 'offerExpiresAt' | 'playStartedAt'>> & {
  offerExpiresAt: string | null
  playStartedAt: string | null
}

export type ArcadeSession = AllRequired<Omit<Schemas['ArcadeSessionDto'], 'endedAt'>> & {
  endedAt: string | null
}

/** One activity on the board: `playing.length` of `capacity` seats are in use. */
export type BoardActivity = AllRequired<
  Omit<Schemas['BoardActivityDto'], 'playing' | 'offered' | 'waiting'>
> & {
  playing: QueuePlayer[]
  offered: QueuePlayer[]
  waiting: QueuePlayer[]
}

/**
 * Everything the main screen shows, read by the backend at one moment. `now` is the server's time: timers are
 * computed from it, never from the device's clock alone. While paused, timers stand still at `pausedSince`. No
 * session running means the queues are closed.
 */
export type Board = {
  now: string
  pausedSince: string | null
  session: ArcadeSession | null
  activities: BoardActivity[]
  /** The fair queue's maximum catch-up (K): the order explanation uses it. */
  maxCatchUpCycles: number
}
