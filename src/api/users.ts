import { useQuery } from '@tanstack/react-query'
import { apiJson } from './client'
import type { User } from './types'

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
