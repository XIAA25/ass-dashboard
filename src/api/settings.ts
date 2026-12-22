import { useQuery } from '@tanstack/react-query'
import { apiJson } from './client'
import type { QueueSettings } from './types'

export const settingsKeys = {
  queue: ['settings', 'queue'] as const,
}

/** Admin only. Players get the same values through the board. */
export function useQueueSettings() {
  return useQuery<QueueSettings>({
    queryKey: settingsKeys.queue,
    queryFn: () => apiJson<QueueSettings>('/admin/settings/queue'),
  })
}

export function updateQueueSettings(settings: QueueSettings): Promise<QueueSettings> {
  return apiJson<QueueSettings>('/admin/settings/queue', { method: 'PUT', json: settings })
}
