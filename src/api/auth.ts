import { useQuery } from '@tanstack/react-query'
import { apiJson, apiVoid } from './client'
import type { User } from './types'

export const authKeys = {
  me: ['me'] as const,
}

/**
 * The logged-in user, or a 401 error when nobody is logged in. Not retried: a 401 is the answer, and retrying
 * would only delay the login screen.
 */
export function useMe() {
  return useQuery<User>({
    queryKey: authKeys.me,
    queryFn: () => apiJson<User>('/users/me'),
    retry: false,
    staleTime: 5 * 60_000,
  })
}

export function login(username: string, password: string): Promise<User> {
  return apiJson<User>('/authentication/login', { method: 'POST', json: { username, password } })
}

/** Registers a player and logs them in (the backend sets the login cookies). */
export function register(username: string, password: string, metaGameOptIn: boolean): Promise<User> {
  return apiJson<User>('/authentication/register', {
    method: 'POST',
    json: { username, password, metaGameOptIn },
  })
}

export function logout(): Promise<void> {
  return apiVoid('/authentication/logout', { method: 'POST' })
}
