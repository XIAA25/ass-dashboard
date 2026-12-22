import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { dinnerKeys } from '../api/dinner'

/** Runs one change at a time, then reads the dinner again: when `run` resolves to true, the page shows the change. */
export function useDinnerAction() {
  const queryClient = useQueryClient()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<unknown>(null)

  async function run(change: () => Promise<unknown>): Promise<boolean> {
    setBusy(true)
    setError(null)
    try {
      await change()
      return true
    } catch (failure) {
      setError(failure)
      return false
    } finally {
      // Also after a failure: it usually means the phase just ended.
      await queryClient.invalidateQueries({ queryKey: dinnerKeys.current })
      setBusy(false)
    }
  }

  return { run, busy, error }
}
