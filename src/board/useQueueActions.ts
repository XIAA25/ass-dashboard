import { useQueryClient } from '@tanstack/react-query'
import { useRef, useState } from 'react'
import {
  adminQueueAction,
  boardKeys,
  queueAction,
  type AdminQueueAction,
  type QueueAction,
} from '../api/board'

/**
 * Runs a queue action, the player's own or the admin's on someone, and reads the board again at once instead of
 * waiting for the next poll. One action at a time; the failure is kept with the activity it happened on, so the
 * row or the popup can show it.
 */
export function useQueueActions() {
  const queryClient = useQueryClient()
  const [busy, setBusy] = useState(false)
  // Known at once, before the next render: a double tap sends one request.
  const running = useRef(false)
  const [failure, setFailure] = useState<{ activityId: number; error: unknown } | null>(null)

  /** Resolves to whether the action succeeded, once the board shows its result. */
  async function execute(activityId: number, request: () => Promise<void>): Promise<boolean> {
    if (running.current) return false
    running.current = true
    setBusy(true)
    setFailure(null)
    let succeeded = true
    try {
      await request()
    } catch (error) {
      succeeded = false
      setFailure({ activityId, error })
    }
    running.current = false
    setBusy(false)
    await queryClient.invalidateQueries({ queryKey: boardKeys.board })
    return succeeded
  }

  return {
    run: (activityId: number, action: QueueAction) =>
      execute(activityId, () => queueAction(activityId, action)),
    runAsAdmin: (activityId: number, action: AdminQueueAction, userId: number) =>
      execute(activityId, () => adminQueueAction(activityId, action, userId)),
    busy,
    errorFor: (activityId: number) => (failure?.activityId === activityId ? failure.error : null),
    clearError: () => setFailure(null),
  }
}
