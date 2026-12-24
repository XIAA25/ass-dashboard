import { useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { boardKeys } from '../../api/board'
import { useBranding } from '../../api/branding'
import { toUserMessage } from '../../api/errors'
import { settingsKeys, updateQueueSettings, useQueueSettings } from '../../api/settings'
import type { QueueSettings as QueueSettingsData } from '../../api/types'
import { ErrorMessage, NumberField, Spinner } from '../../components/ui'
import { SettingsForm } from './SettingsForm'
import { DEFAULT_BRANDING } from '../../theme/branding'

const WHOLE_NUMBER = /^\d+$/

type Field = keyof QueueSettingsData

// The fields as typed: strings, so a field can be emptied while editing. The backend checks the ranges again.
type Draft = Record<Field, string>

function toDraft(settings: QueueSettingsData): Draft {
  return {
    turnOfferSeconds: String(settings.turnOfferSeconds),
    crossActivityTurnOfferSeconds: String(settings.crossActivityTurnOfferSeconds),
    courtesyCooldownSeconds: String(settings.courtesyCooldownSeconds),
    maxCatchUpCycles: String(settings.maxCatchUpCycles),
    coinsPerCycle: String(settings.coinsPerCycle),
  }
}

/** How turns are offered and what a cycle pays. */
export function QueueSettings() {
  const settings = useQueueSettings()
  if (settings.isPending) return <Spinner />
  if (settings.isError) return <ErrorMessage>{toUserMessage(settings.error)}</ErrorMessage>
  return <QueueSettingsForm saved={settings.data} />
}

function QueueSettingsForm({ saved }: { saved: QueueSettingsData }) {
  const queryClient = useQueryClient()
  const { currencyName } = useBranding().data ?? DEFAULT_BRANDING
  const [draft, setDraft] = useState<Draft>(() => toDraft(saved))
  const [error, setError] = useState<unknown>(null)
  const [busy, setBusy] = useState(false)
  const [savedMessage, setSavedMessage] = useState(false)

  // A save elsewhere (another admin, another tab) replaces the starting values.
  useEffect(() => {
    setDraft(toDraft(saved))
  }, [saved])

  const complete = Object.values(draft).every((value) => WHOLE_NUMBER.test(value))

  function field(name: Field) {
    return {
      id: `settings-${name}`,
      value: draft[name],
      min: 0,
      required: true,
      onChange: (event: { target: { value: string } }) => {
        setDraft((current) => ({ ...current, [name]: event.target.value }))
        setSavedMessage(false)
      },
    }
  }

  async function handleSave() {
    setBusy(true)
    setError(null)
    setSavedMessage(false)
    try {
      const updated = await updateQueueSettings({
        turnOfferSeconds: Number(draft.turnOfferSeconds),
        crossActivityTurnOfferSeconds: Number(draft.crossActivityTurnOfferSeconds),
        courtesyCooldownSeconds: Number(draft.courtesyCooldownSeconds),
        maxCatchUpCycles: Number(draft.maxCatchUpCycles),
        coinsPerCycle: Number(draft.coinsPerCycle),
      })
      queryClient.setQueryData(settingsKeys.queue, updated)
      void queryClient.invalidateQueries({ queryKey: boardKeys.board })
      setSavedMessage(true)
    } catch (failure) {
      setError(failure)
    } finally {
      setBusy(false)
    }
  }

  return (
    <SettingsForm
      disabled={busy || !complete}
      error={error}
      saved={savedMessage && 'Saved. It counts from the next turn.'}
      onSave={handleSave}
    >
      <NumberField
        label="Time to accept a turn"
        unit="seconds"
        hint="30 to 600"
        explanation="How long a player has to accept when their turn comes. A turn already offered keeps its time."
        max={600}
        {...field('turnOfferSeconds')}
      />
      <NumberField
        label="While playing elsewhere"
        unit="seconds"
        hint="10 to 300"
        explanation="The time to accept for a player who is playing another game when a seat frees up. No longer than the time above."
        max={300}
        {...field('crossActivityTurnOfferSeconds')}
      />
      <NumberField
        label="Courtesy cooldown"
        unit="seconds"
        hint="0 to 300, 0 is off"
        explanation="After playing a game nobody was waiting for, how long before the player can join it again."
        max={300}
        {...field('courtesyCooldownSeconds')}
      />
      <NumberField
        label="Maximum catch-up"
        unit="cycles"
        hint="0 to 10, 0 is off"
        explanation="How far behind whoever has played a game the most a player joining it is counted. The rest of a bigger gap counts as played."
        max={10}
        {...field('maxCatchUpCycles')}
      />
      <NumberField
        label="Reward per cycle"
        unit={currencyName}
        hint="0 to 1,000,000"
        explanation="What a finished cycle pays players with the meta-game on. An activity can have its own amount instead."
        max={1000000}
        {...field('coinsPerCycle')}
      />
    </SettingsForm>
  )
}
