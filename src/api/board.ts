import { useQuery } from '@tanstack/react-query'
import { apiJson, apiVoid } from './client'
import type { Board } from './types'

export const boardKeys = {
  board: ['board'] as const,
}

/** How often the board is read. Each read costs the backend a fixed 10 queries (ADR-008). */
export const BOARD_POLL_INTERVAL_MS = 2000

/**
 * The board, polled every 2 seconds. Polling continues in a background tab: on a PC that lets the tab title
 * announce "Your turn!". Phones suspend background pages anyway, so it costs them nothing.
 */
export function useBoard() {
  return useQuery<Board>({
    queryKey: boardKeys.board,
    queryFn: () => apiJson<Board>('/board'),
    refetchInterval: BOARD_POLL_INTERVAL_MS,
    refetchIntervalInBackground: true,
    staleTime: 0,
  })
}

/** The player's own order of the activities, first to last; an empty list goes back to sorted by name. */
export function saveActivityOrder(activityIds: number[]): Promise<void> {
  return apiVoid('/activities/order', { method: 'PUT', json: { activityIds } })
}

export type QueueAction = 'join' | 'leave' | 'accept' | 'skip' | 'done'

/** A player's own queue action. The response (that queue's view) is not used: the board is read again instead. */
export function queueAction(activityId: number, action: QueueAction): Promise<void> {
  return apiVoid(`/activities/${activityId}/queue/${action}`, { method: 'POST' })
}

/** `kick` removes a player whatever their state: a play ends. */
export type AdminQueueAction = 'prioritize' | 'kick' | 'add' | 'set-playing'

/** An admin's action on someone in, or added to, an activity's queue. */
export function adminQueueAction(
  activityId: number,
  action: AdminQueueAction,
  userId: number,
): Promise<void> {
  return apiVoid(`/admin/activities/${activityId}/queue/${action}/${userId}`, { method: 'POST' })
}

export type SessionAction = 'start' | 'end'
export type PauseAction = 'pause' | 'resume'

export function sessionAction(action: SessionAction): Promise<void> {
  return apiVoid(`/admin/sessions/${action}`, { method: 'POST' })
}

export function pauseAction(action: PauseAction): Promise<void> {
  return apiVoid(`/admin/queue/${action}`, { method: 'POST' })
}
