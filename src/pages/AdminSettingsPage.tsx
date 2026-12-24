import { useQueryClient } from '@tanstack/react-query'
import { useEffect, useState, type FormEvent } from 'react'
import { boardKeys } from '../api/board'
import { useBranding } from '../api/branding'
import { toUserMessage } from '../api/errors'
import { settingsKeys, updateQueueSettings, useQueueSettings } from '../api/settings'
import type { QueueSettings } from '../api/types'
import { Button, Card, ErrorMessage, NumberField, Spinner } from '../components/ui'
import { DEFAULT_BRANDING } from '../theme/branding'
import { BackupCard } from './BackupCard'
import { DinnerSettingsCard } from './DinnerSettingsCard'
import { GachaSettingsCard } from './GachaSettingsCard'
import { PlayerAddressCard } from './PlayerAddressCard'
import { PrestigeSettingsCard } from './PrestigeSettingsCard'

const WHOLE_NUMBER = /^\d+$/

type Field = keyof QueueSettings

// The fields as typed: strings, so a field can be emptied while editing. The backend checks the ranges again.
type Draft = Record<Field, string>

function toDraft(settings: QueueSettings): Draft {
  return {
    turnOfferSeconds: String(settings.turnOfferSeconds),
    crossActivityTurnOfferSeconds: String(settings.crossActivityTurnOfferSeconds),
    courtesyCooldownSeconds: String(settings.courtesyCooldownSeconds),
    maxCatchUpCycles: String(settings.maxCatchUpCycles),
    coinsPerCycle: String(settings.coinsPerCycle),
  }
}

/** The admin's settings (DESIGN.md, Admin pages), one card per feature. */
export function AdminSettingsPage() {
  const settings = useQueueSettings()
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-1">
        <h1 className="text-[28px] font-bold">Settings</h1>
        <p className="text-[15px] text-fg-muted">How the arcade works for everyone.</p>
      </div>
      {settings.isPending ? (
        <Spinner />
      ) : settings.isError ? (
        <ErrorMessage>{toUserMessage(settings.error)}</ErrorMessage>
      ) : (
        <QueueSettingsForm saved={settings.data} />
      )}
      <DinnerSettingsCard />
      <PrestigeSettingsCard />
      <GachaSettingsCard />
      <PlayerAddressCard />
      <BackupCard />
    </div>
  )
}

function QueueSettingsForm({ saved }: { saved: QueueSettings }) {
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

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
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
    <Card className="flex max-w-[560px] flex-col gap-5">
      <div className="flex flex-col gap-1">
        <h2 className="text-lg font-semibold">Queue</h2>
        <p className="text-[13px] text-fg-muted">
          Changes apply from the next turn, cooldown or join. A turn already offered keeps its time.
        </p>
      </div>
      <form onSubmit={handleSubmit} className="flex flex-col gap-5">
        <NumberField
          label="Time to accept a turn"
          unit="seconds"
          hint="30 to 600. How long a player has to accept when their turn comes."
          max={600}
          {...field('turnOfferSeconds')}
        />
        <NumberField
          label="Time to accept while playing elsewhere"
          unit="seconds"
          hint="10 to 300, and no longer than the time above. For a player who is playing another game when a seat frees up."
          max={300}
          {...field('crossActivityTurnOfferSeconds')}
        />
        <NumberField
          label="Courtesy cooldown"
          unit="seconds"
          hint="0 to 300; 0 switches it off. After playing a game nobody was waiting for, how long before the player can join it again."
          max={300}
          {...field('courtesyCooldownSeconds')}
        />
        <NumberField
          label="Maximum catch-up"
          unit="cycles"
          hint="0 to 10; 0 switches catching up off. How far behind whoever has played a game the most tonight a player joining it is counted. A bigger gap is forgiven: those cycles count as played."
          max={10}
          {...field('maxCatchUpCycles')}
        />
        <NumberField
          label="Reward per cycle"
          unit={currencyName}
          hint="0 to 1,000,000. What a finished cycle pays players with the meta-game on. An activity can have its own amount instead, on the Activities page."
          max={1000000}
          {...field('coinsPerCycle')}
        />
        {error !== null && <ErrorMessage>{toUserMessage(error)}</ErrorMessage>}
        <Button type="submit" disabled={busy || !complete}>
          Save queue settings
        </Button>
        {savedMessage && (
          <p role="status" className="text-[13px] font-medium text-fg-muted">
            Saved. Players see the new values within a few seconds.
          </p>
        )}
      </form>
    </Card>
  )
}
