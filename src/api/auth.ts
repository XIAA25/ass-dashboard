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

/** Sets a new password with the admin's code and logs the player in. */
export function resetPassword(username: string, code: string, newPassword: string): Promise<User> {
  return apiJson<User>('/authentication/reset-password', {
    method: 'POST',
    json: { username, code, newPassword },
  })
}

export function changePassword(currentPassword: string, newPassword: string): Promise<void> {
  return apiVoid('/users/me/password', { method: 'PUT', json: { currentPassword, newPassword } })
}

/** Switches the meta-game (gacha and achievements together) on or off for the logged-in user. */
export function saveMetaGameOptIn(metaGameOptIn: boolean): Promise<void> {
  return apiVoid('/users/me/meta-game', { method: 'PUT', json: { metaGameOptIn } })
}

export function logout(): Promise<void> {
  return apiVoid('/authentication/logout', { method: 'POST' })
}
