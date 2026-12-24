import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { authKeys, saveMetaGameOptIn } from '../api/auth'
import { toUserMessage } from '../api/errors'
import { ErrorMessage, Popup, Switch } from './ui'

/**
 * A player switches the achievements and the gacha on or off for themselves (DESIGN.md, Meta-game). It doesn't ask
 * first: nothing is deleted.
 */
export function MetaGamePopup({ optedIn, onClose }: { optedIn: boolean; onClose: () => void }) {
  const queryClient = useQueryClient()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<unknown>(null)

  async function handleSwitch(takePart: boolean) {
    setBusy(true)
    setError(null)
    try {
      await saveMetaGameOptIn(takePart)
      await queryClient.invalidateQueries({ queryKey: authKeys.me })
    } catch (failure) {
      setError(failure)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Popup title="Meta-game" onClose={onClose}>
      <div className="mt-3 flex items-center justify-between gap-4">
        <span className="text-[15px]">I take part</span>
        <Switch
          label="I take part"
          checked={optedIn}
          disabled={busy}
          onChange={(takePart) => void handleSwitch(takePart)}
        />
      </div>
      <div className="mt-3 flex flex-col gap-3 text-[15px] leading-[1.55] text-fg-muted">
        <p>
          The achievements and the gacha together: rewards for playing. The queues work the same without it.
        </p>
        <p>
          {optedIn
            ? 'Switch it off and you no longer see it, unlock nothing and aren’t on the leaderboard. Nothing is deleted.'
            : 'Switch it on and everything you had is back. What you played in the meantime counts too.'}
        </p>
        {error !== null && <ErrorMessage>{toUserMessage(error)}</ErrorMessage>}
      </div>
    </Popup>
  )
}
