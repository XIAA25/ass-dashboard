import { useQueryClient } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { discordKeys, saveDiscordUserId } from '../api/discord'
import { toUserMessage } from '../api/errors'
import { Button, ErrorMessage, Sheet, TextField } from './ui'

const FORM_ID = 'discord-form'

/** A player turns Discord messages on or off for themselves (DESIGN.md, Discord sheet). */
export function DiscordSheet({
  savedId,
  onClose,
}: {
  /** The Discord user ID messages go to now; null when they are off. */
  savedId: string | null
  onClose: () => void
}) {
  const queryClient = useQueryClient()
  const [discordUserId, setDiscordUserId] = useState(savedId ?? '')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<unknown>(null)
  const typed = discordUserId.trim()

  async function save(newId: string | null) {
    setBusy(true)
    setError(null)
    try {
      await saveDiscordUserId(newId)
      await queryClient.invalidateQueries({ queryKey: discordKeys.mine })
      onClose()
    } catch (failure) {
      setError(failure)
      setBusy(false)
    }
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    void save(typed)
  }

  return (
    <Sheet
      title="Discord messages"
      subtitle={
        savedId
          ? 'On: you get a message when it’s your turn, and for dinner.'
          : 'Get a message when it’s your turn, and for dinner.'
      }
      onClose={onClose}
      footer={
        <>
          {error !== null && <ErrorMessage>{toUserMessage(error)}</ErrorMessage>}
          <Button type="submit" form={FORM_ID} size="lg" disabled={busy || typed === '' || typed === savedId}>
            {savedId ? 'Save' : 'Turn on'}
          </Button>
          {savedId && (
            <Button variant="ghost" disabled={busy} onClick={() => void save(null)}>
              Turn off
            </Button>
          )}
        </>
      }
    >
      <form id={FORM_ID} onSubmit={handleSubmit} className="flex flex-col gap-4 pb-2">
        <TextField
          id="discord-user-id"
          label="Your Discord user ID"
          inputMode="numeric"
          autoComplete="off"
          placeholder="123456789012345678"
          maxLength={30}
          hint="A long number, not your username. Only use your own."
          value={discordUserId}
          onChange={(event) => setDiscordUserId(event.target.value)}
        />
        <div className="flex flex-col gap-1.5 rounded-xl bg-surface-2 p-3 text-[13px] text-fg-muted">
          <p className="font-semibold text-fg">Where to find it</p>
          <ol className="flex list-decimal flex-col gap-1 pl-4">
            <li>In Discord, open Settings, then Advanced, and turn on Developer Mode.</li>
            <li>Open a server and tap your own name to see your profile.</li>
            <li>Tap the three dots, then Copy User ID.</li>
          </ol>
          <p>
            You also need to be in a server the arcade’s bot is in, and to allow messages from its members.
          </p>
        </div>
      </form>
    </Sheet>
  )
}
