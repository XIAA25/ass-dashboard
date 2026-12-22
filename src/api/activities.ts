import { useQuery } from '@tanstack/react-query'
import { apiJson } from './client'
import type { Activity, ActivityFields } from './types'

export const activityKeys = {
  all: ['activities'] as const,
}

/** Every activity, on or off, sorted by name. Admin only: players see the ones that are on through the board. */
export function useActivities() {
  return useQuery<Activity[]>({
    queryKey: activityKeys.all,
    queryFn: () => apiJson<Activity[]>('/admin/activities'),
  })
}

/** A new activity starts on. */
export function createActivity(fields: ActivityFields): Promise<Activity> {
  return apiJson<Activity>('/admin/activities', { method: 'POST', json: fields })
}

/** Replaces every field, on/off included: the backend has no partial update. */
export function updateActivity({ id, ...fields }: Activity): Promise<Activity> {
  return apiJson<Activity>(`/admin/activities/${id}`, { method: 'PUT', json: fields })
}
