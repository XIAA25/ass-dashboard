import { useQueryClient } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { achievementKeys, updateAchievementSettings, useAchievementSettings } from '../api/achievements'
import { useBranding } from '../api/branding'
import { toUserMessage } from '../api/errors'
import type { AchievementSettings } from '../api/types'
import { Button, Card, ErrorMessage, NumberField, Spinner } from '../components/ui'
import { DEFAULT_BRANDING } from '../theme/branding'

const WHOLE_NUMBER = /^\d+$/

export function PrestigeSettingsCard() {
  const settings = useAchievementSettings()
  if (settings.isPending) return <Spinner />
  if (settings.isError) return <ErrorMessage>{toUserMessage(settings.error)}</ErrorMessage>
  return <PrestigeSettingsForm saved={settings.data} />
}

function PrestigeSettingsForm({ saved }: { saved: AchievementSettings }) {
  const queryClient = useQueryClient()
  const { currencyName } = useBranding().data ?? DEFAULT_BRANDING
  // As typed since the last save; null: the saved value.
  const [typedThreshold, setTypedThreshold] = useState<string | null>(null)
  const [typedReward, setTypedReward] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<unknown>(null)
  const [savedMessage, setSavedMessage] = useState(false)
  const threshold = typedThreshold ?? String(saved.prestigeThreshold)
  const reward = typedReward ?? String(saved.prestigeReward)
  const offered = saved.offeredPerRun
  const outOfReach = Number(threshold) > offered

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setBusy(true)
    setError(null)
    setSavedMessage(false)
    try {
      const updated = await updateAchievementSettings({
        prestigeThreshold: Number(threshold),
        prestigeReward: Number(reward),
      })
      queryClient.setQueryData(achievementKeys.settings, updated)
      setTypedThreshold(null)
      setTypedReward(null)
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
        <h2 className="text-lg font-semibold">Prestige</h2>
        <p className="text-[13px] text-fg-muted">
          Changes apply at once, also for players who are already on their way.
        </p>
      </div>
      <form onSubmit={handleSubmit} className="flex flex-col gap-5">
        <NumberField
          id="settings-prestigeThreshold"
          label="Needed for a prestige"
          unit="achievements"
          hint="1 to 1000. How many achievements that reset after a prestige a player unlocks first."
          min={1}
          max={1000}
          required
          value={threshold}
          onChange={(event) => {
            setTypedThreshold(event.target.value)
            setSavedMessage(false)
          }}
        />
        <p
          className={`rounded-xl px-3 py-2.5 text-[13px] ${outOfReach ? 'bg-warning-soft text-fg' : 'bg-surface-2 text-fg-muted'}`}
        >
          {offered === 0
            ? 'No achievement resets after a prestige yet'
            : `There ${offered === 1 ? 'is 1 achievement' : `are ${offered.toLocaleString()} achievements`} to unlock between two prestiges now`}
          {outOfReach ? ', so nobody can reach this.' : '.'}
        </p>
        <NumberField
          id="settings-prestigeReward"
          label="Prestige reward"
          unit={currencyName}
          hint="1 to 1000000. What a player gets for each prestige."
          min={1}
          max={1_000_000}
          required
          value={reward}
          onChange={(event) => {
            setTypedReward(event.target.value)
            setSavedMessage(false)
          }}
        />
        {error !== null && <ErrorMessage>{toUserMessage(error)}</ErrorMessage>}
        <Button type="submit" disabled={busy || !WHOLE_NUMBER.test(threshold) || !WHOLE_NUMBER.test(reward)}>
          Save prestige settings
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
