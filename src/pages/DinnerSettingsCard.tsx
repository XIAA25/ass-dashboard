import { useQueryClient } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { dinnerKeys, updateDinnerSettings, useDinnerSettings } from '../api/dinner'
import { toUserMessage } from '../api/errors'
import type { DinnerSettings } from '../api/types'
import { Button, Card, ErrorMessage, NumberField, Spinner } from '../components/ui'

const WHOLE_NUMBER = /^\d+$/

export function DinnerSettingsCard() {
  const settings = useDinnerSettings()
  if (settings.isPending) return <Spinner />
  if (settings.isError) return <ErrorMessage>{toUserMessage(settings.error)}</ErrorMessage>
  return <DinnerSettingsForm saved={settings.data} />
}

function DinnerSettingsForm({ saved }: { saved: DinnerSettings }) {
  const queryClient = useQueryClient()
  // As typed since the last save; null: the saved value.
  const [voting, setVoting] = useState<string | null>(null)
  const [ordering, setOrdering] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<unknown>(null)
  const [savedMessage, setSavedMessage] = useState(false)
  const votingMinutes = voting ?? String(saved.votingMinutes)
  const orderingMinutes = ordering ?? String(saved.orderingMinutes)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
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
    <Card className="flex max-w-[560px] flex-col gap-5">
      <div className="flex flex-col gap-1">
        <h2 className="text-lg font-semibold">Dinner</h2>
        <p className="text-[13px] text-fg-muted">Changes apply from the next dinner poll.</p>
      </div>
      <form onSubmit={handleSubmit} className="flex flex-col gap-5">
        <NumberField
          id="settings-votingMinutes"
          label="Time to vote"
          unit="minutes"
          hint="1 to 180. Voting ends by itself after this time; you can also end it earlier."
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
          hint="1 to 180. Counts from the moment voting ends."
          min={1}
          max={180}
          required
          value={orderingMinutes}
          onChange={(event) => {
            setOrdering(event.target.value)
            setSavedMessage(false)
          }}
        />
        {error !== null && <ErrorMessage>{toUserMessage(error)}</ErrorMessage>}
        <Button
          type="submit"
          disabled={busy || !WHOLE_NUMBER.test(votingMinutes) || !WHOLE_NUMBER.test(orderingMinutes)}
        >
          Save dinner settings
        </Button>
        {savedMessage && (
          <p role="status" className="text-[13px] font-medium text-fg-muted">
            Saved.
          </p>
        )}
      </form>
    </Card>
  )
}
