import { useQuery } from '@tanstack/react-query'
import { apiJson, apiVoid } from './client'
import type { DiscordSettings } from './types'

export const discordKeys = {
  mine: ['discord'] as const,
}

/** Whether the arcade sends Discord messages, and where the logged-in user gets theirs. */
export function useDiscordSettings() {
  return useQuery<DiscordSettings>({
    queryKey: discordKeys.mine,
    queryFn: () => apiJson<DiscordSettings>('/users/me/discord'),
    staleTime: 5 * 60_000,
  })
}

/** Turns the messages on, or off with null. */
export function saveDiscordUserId(discordUserId: string | null): Promise<void> {
  return apiVoid('/users/me/discord', { method: 'PUT', json: { discordUserId } })
}
