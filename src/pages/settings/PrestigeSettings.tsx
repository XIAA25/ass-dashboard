import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { achievementKeys, updateAchievementSettings, useAchievementSettings } from '../../api/achievements'
import { useBranding } from '../../api/branding'
import { toUserMessage } from '../../api/errors'
import type { AchievementSettings } from '../../api/types'
import { ErrorMessage, NumberField, Spinner } from '../../components/ui'
import { SettingsForm } from './SettingsForm'
import { SettingsNote } from './SettingsNote'
import { DEFAULT_BRANDING } from '../../theme/branding'

const WHOLE_NUMBER = /^\d+$/

/** What a prestige takes and pays. */
export function PrestigeSettings() {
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

  async function handleSave() {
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
    <SettingsForm
      disabled={busy || !WHOLE_NUMBER.test(threshold) || !WHOLE_NUMBER.test(reward)}
      error={error}
      saved={savedMessage && 'Saved. It counts at once.'}
      onSave={handleSave}
    >
      <NumberField
        id="settings-prestigeThreshold"
        label="Needed for a prestige"
        unit="achievements"
        hint="1 to 1000"
        explanation="How many achievements that reset after a prestige a player unlocks first. Also counts for players who are on their way."
        min={1}
        max={1000}
        required
        value={threshold}
        onChange={(event) => {
          setTypedThreshold(event.target.value)
          setSavedMessage(false)
        }}
      />
      <SettingsNote warning={outOfReach}>
        {offered === 0
          ? 'No achievement resets after a prestige yet'
          : `A run has ${offered.toLocaleString()} ${offered === 1 ? 'achievement' : 'achievements'} to unlock now`}
        {outOfReach ? ', so nobody can reach this.' : '.'}
      </SettingsNote>
      <NumberField
        id="settings-prestigeReward"
        label="Prestige reward"
        unit={currencyName}
        hint="1 to 1,000,000"
        min={1}
        max={1_000_000}
        required
        value={reward}
        onChange={(event) => {
          setTypedReward(event.target.value)
          setSavedMessage(false)
        }}
      />
    </SettingsForm>
  )
}
