import type { BannedUser } from '../api/types'

/** "since 12 December 2026" */
export function bannedSince(user: BannedUser): string {
  return `since ${new Date(user.bannedAt).toLocaleDateString([], { dateStyle: 'long' })}`
}
