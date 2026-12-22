import type { BannedUser } from '../api/types'

export function bannedOn(user: BannedUser): string {
  return `Banned on ${new Date(user.bannedAt).toLocaleDateString([], { dateStyle: 'medium' })}`
}
