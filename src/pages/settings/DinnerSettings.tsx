import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { dinnerKeys, updateDinnerSettings, useDinnerSettings } from '../../api/dinner'
import { toUserMessage } from '../../api/errors'
import type { DinnerSettings as DinnerSettingsData } from '../../api/types'
import { ErrorMessage, NumberField, Spinner } from '../../components/ui'
import { SettingsForm } from './SettingsForm'

const WHOLE_NUMBER = /^\d+$/

/** How long a dinner poll takes. */
export function DinnerSettings() {
  const settings = useDinnerSettings()
  if (settings.isPending) return <Spinner />
  if (settings.isError) return <ErrorMessage>{toUserMessage(settings.error)}</ErrorMessage>
  return <DinnerSettingsForm saved={settings.data} />
}

function DinnerSettingsForm({ saved }: { saved: DinnerSettingsData }) {
  const queryClient = useQueryClient()
  // As typed since the last save; null: the saved value.
  const [voting, setVoting] = useState<string | null>(null)
  const [ordering, setOrdering] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<unknown>(null)
  const [savedMessage, setSavedMessage] = useState(false)
  const votingMinutes = voting ?? String(saved.votingMinutes)
  const orderingMinutes = ordering ?? String(saved.orderingMinutes)

  async function handleSave() {
    setBusy(true)
    setError(null)
    setSavedMessage(false)
    try {
      const updated = await updateDinnerSettings({
        votingMinutes: Number(votingMinutes),
        orderingMinutes: Number(orderingMinutes),
      })
      queryClient.setQueryData(dinnerKeys.settings, updated)
      setVoting(null)
      setOrdering(null)
      setSavedMessage(true)
    } catch (failure) {
      setError(failure)
    } finally {
      setBusy(false)
    }
  }

  return (
    <SettingsForm
      disabled={busy || !WHOLE_NUMBER.test(votingMinutes) || !WHOLE_NUMBER.test(orderingMinutes)}
      error={error}
      saved={savedMessage && 'Saved. It counts from the next poll.'}
      onSave={handleSave}
    >
      <NumberField
        id="settings-votingMinutes"
        label="Time to vote"
        unit="minutes"
        hint="1 to 180"
        explanation="Voting ends by itself after this time. You can also end it earlier."
        min={1}
        max={180}
        required
        value={votingMinutes}
        onChange={(event) => {
          setVoting(event.target.value)
          setSavedMessage(false)
        }}
      />
      <NumberField
        id="settings-orderingMinutes"
        label="Time to order"
        unit="minutes"
        hint="1 to 180"
        explanation="Counts from the moment voting ends."
        min={1}
        max={180}
        required
        value={orderingMinutes}
        onChange={(event) => {
          setOrdering(event.target.value)
          setSavedMessage(false)
        }}
      />
    </SettingsForm>
  )
}
