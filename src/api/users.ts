import { useQuery, type QueryClient } from '@tanstack/react-query'
import { apiJson, apiVoid } from './client'
import type { PasswordResetCode, User } from './types'

export const userKeys = {
  all: ['users'] as const,
}

/** Every account, banned ones too, sorted by username. Admin only. Always read again: someone may have registered a moment ago. */
export function useUsers() {
  return useQuery<User[]>({
    queryKey: userKeys.all,
    queryFn: () => apiJson<User[]>('/admin/users'),
    staleTime: 0,
  })
}

/** Admin: the player leaves every queue and cannot log in until unbanned. */
export function banUser(userId: number): Promise<User> {
  return apiJson<User>(`/admin/users/${userId}/ban`, { method: 'POST' })
}

export function unbanUser(userId: number): Promise<User> {
  return apiJson<User>(`/admin/users/${userId}/unban`, { method: 'POST' })
}

/** Puts a changed account in the loaded list, so the screen follows at once. */
export function rememberUser(queryClient: QueryClient, changed: User) {
  queryClient.setQueryData<User[]>(userKeys.all, (users) =>
    users?.map((user) => (user.id === changed.id ? changed : user)),
  )
}

/** Admin: adds to the player's currency at once; it can't be undone. */
export function giveCoins(userId: number, amount: number): Promise<void> {
  return apiVoid(`/admin/users/${userId}/coins`, { method: 'POST', json: { amount } })
}

/** Admin: pulls that cost the player nothing; it can't be undone. */
export function giveFreePulls(userId: number, amount: number): Promise<void> {
  return apiVoid(`/admin/users/${userId}/free-pulls`, { method: 'POST', json: { amount } })
}

/** Admin: lets the player create this many items of a rarity; it can't be undone. */
export function giveCreations(userId: number, rarityId: number, amount: number): Promise<void> {
  return apiVoid(`/admin/users/${userId}/creations`, { method: 'POST', json: { rarityId, amount } })
}

/** Admin: a one-time code for someone who forgot their password. Replaces an earlier code. */
export function createPasswordResetCode(userId: number): Promise<PasswordResetCode> {
  return apiJson<PasswordResetCode>(`/admin/users/${userId}/password-reset-code`, { method: 'POST' })
}
