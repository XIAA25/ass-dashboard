import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { boardKeys, queueAction, type QueueAction } from '../api/board'

/**
 * Runs a player's queue action and reads the board again at once, instead of waiting for the next poll. One
 * action at a time; the failure is kept with the activity it happened on, so the card can show it.
 */
export function useQueueActions() {
  const queryClient = useQueryClient()
  const [pending, setPending] = useState<{ activityId: number; action: QueueAction } | null>(null)
  const [failure, setFailure] = useState<{ activityId: number; error: unknown } | null>(null)

  async function run(activityId: number, action: QueueAction) {
    setPending({ activityId, action })
    setFailure(null)
    try {
      await queueAction(activityId, action)
    } catch (error) {
      setFailure({ activityId, error })
    } finally {
      setPending(null)
      await queryClient.invalidateQueries({ queryKey: boardKeys.board })
    }
  }

  return {
    run,
    pending,
    errorFor: (activityId: number) => (failure?.activityId === activityId ? failure.error : null),
  }
}
