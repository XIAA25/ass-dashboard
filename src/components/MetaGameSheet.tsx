import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { authKeys, saveMetaGameOptIn } from '../api/auth'
import { toUserMessage } from '../api/errors'
import { Button, ErrorMessage, Sheet } from './ui'

/** A player switches the achievements and the gacha on or off for themselves (DESIGN.md, Meta-game sheet). */
export function MetaGameSheet({ optedIn, onClose }: { optedIn: boolean; onClose: () => void }) {
  const queryClient = useQueryClient()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<unknown>(null)

  async function handleSwitch() {
    setBusy(true)
    setError(null)
    try {
      await saveMetaGameOptIn(!optedIn)
      await queryClient.invalidateQueries({ queryKey: authKeys.me })
      onClose()
    } catch (failure) {
      setError(failure)
      setBusy(false)
    }
  }

  return (
    <Sheet
      title="Meta-game"
      subtitle={optedIn ? 'On: you take part.' : 'Off: you don’t take part.'}
      onClose={onClose}
      footer={
        <>
          {error !== null && <ErrorMessage>{toUserMessage(error)}</ErrorMessage>}
          <Button
            variant={optedIn ? 'secondary' : 'primary'}
            size="lg"
            disabled={busy}
            onClick={() => void handleSwitch()}
          >
            {optedIn ? 'Turn off' : 'Turn on'}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-3 pb-2 text-[15px] text-fg-muted">
        <p>
          The achievements and the gacha together: rewards for playing. The queues work the same without it.
        </p>
        <p>
          {optedIn
            ? 'Turn it off and you no longer see it, unlock nothing and aren’t on the leaderboard. Nothing is deleted.'
            : 'Turn it on and everything you had is back. What you played in the meantime counts too.'}
        </p>
      </div>
    </Sheet>
  )
}
