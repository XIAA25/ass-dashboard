import { useQuery } from '@tanstack/react-query'
import { apiJson } from './client'
import type { PasswordResetCode, User } from './types'

export const userKeys = {
  all: ['users'] as const,
}

/** Every account, sorted by username. Admin only. Always read again: someone may have registered a moment ago. */
export function useUsers() {
  return useQuery<User[]>({
    queryKey: userKeys.all,
    queryFn: () => apiJson<User[]>('/admin/users'),
    staleTime: 0,
  })
}

/** Admin: a one-time code for someone who forgot their password. Replaces an earlier code. */
export function createPasswordResetCode(userId: number): Promise<PasswordResetCode> {
  return apiJson<PasswordResetCode>(`/admin/users/${userId}/password-reset-code`, { method: 'POST' })
}
