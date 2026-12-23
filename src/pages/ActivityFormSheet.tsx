import { useQueryClient } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { activityKeys, createActivity, updateActivity } from '../api/activities'
import { boardKeys } from '../api/board'
import { useBranding } from '../api/branding'
import { toUserMessage } from '../api/errors'
import { useQueueSettings } from '../api/settings'
import type { Activity } from '../api/types'
import { Button, ErrorMessage, NumberField, Sheet, TextField } from '../components/ui'
import { DEFAULT_BRANDING } from '../theme/branding'

const FORM_ID = 'activity-form'
const WHOLE_NUMBER = /^\d+$/

/**
 * Adds an activity, or edits one (DESIGN.md, Admin pages). On/off is not here: it is the switch in the list, and
 * saving keeps it as it is. The backend checks the name and the ranges again and words any refusal.
 */
export function ActivityFormSheet({
  activity,
  takenSeats,
  onClose,
}: {
  /** The activity to edit; null adds a new one. */
  activity: Activity | null
  /** Seats in use now (playing or offered), to say what lowering the seats does. */
  takenSeats: number
  onClose: () => void
}) {
  const queryClient = useQueryClient()
  // The fields as typed: strings, so a number can be emptied while editing.
  const [name, setName] = useState(activity?.name ?? '')
  const [capacity, setCapacity] = useState(String(activity?.capacity ?? 1))
  const [minimumCycleSeconds, setMinimumCycleSeconds] = useState(String(activity?.minimumCycleSeconds ?? 60))
  // Empty pays the default from the settings.
  const [coinsPerCycle, setCoinsPerCycle] = useState(String(activity?.coinsPerCycle ?? ''))
  const defaultCoins = useQueueSettings().data?.coinsPerCycle
  const { currencyName } = useBranding().data ?? DEFAULT_BRANDING
  const [error, setError] = useState<unknown>(null)
  const [busy, setBusy] = useState(false)

  const complete =
    name.trim() !== '' &&
    WHOLE_NUMBER.test(capacity) &&
    WHOLE_NUMBER.test(minimumCycleSeconds) &&
    (coinsPerCycle === '' || WHOLE_NUMBER.test(coinsPerCycle))
  const belowTakenSeats = WHOLE_NUMBER.test(capacity) && Number(capacity) < takenSeats

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setBusy(true)
    setError(null)
    const fields = {
      name,
      capacity: Number(capacity),
      minimumCycleSeconds: Number(minimumCycleSeconds),
      coinsPerCycle: coinsPerCycle === '' ? null : Number(coinsPerCycle),
    }
    try {
      if (activity) await updateActivity({ ...activity, ...fields })
      else await createActivity(fields)
      void queryClient.invalidateQueries({ queryKey: boardKeys.board })
      // Awaited, so the list already shows the change when the sheet closes.
      await queryClient.invalidateQueries({ queryKey: activityKeys.all })
      onClose()
    } catch (failure) {
      setError(failure)
      setBusy(false)
    }
  }

  return (
    <Sheet
      title={activity ? `Edit ${activity.name}` : 'Add an activity'}
      onClose={onClose}
      footer={
        <>
          {error !== null && <ErrorMessage>{toUserMessage(error)}</ErrorMessage>}
          {/* Outside the form element (the footer stays visible while the fields scroll), so linked by id. */}
          <Button type="submit" form={FORM_ID} size="lg" disabled={busy || !complete}>
            {activity ? 'Save changes' : 'Add the activity'}
          </Button>
        </>
      }
    >
      <form id={FORM_ID} onSubmit={handleSubmit} className="flex flex-col gap-5 pb-2">
        <TextField
          id="activity-name"
          label="Name"
          value={name}
          maxLength={50}
          required
          autoComplete="off"
          onChange={(event) => setName(event.target.value)}
        />
        <NumberField
          id="activity-capacity"
          label="Seats"
          unit={capacity === '1' ? 'player at the same time' : 'players at the same time'}
          hint={
            belowTakenSeats
              ? `${takenSeats} seats are taken now. Nobody is removed: new turns wait until enough seats are free.`
              : '1 to 100.'
          }
          value={capacity}
          min={1}
          max={100}
          required
          onChange={(event) => setCapacity(event.target.value)}
        />
        <NumberField
          id="activity-minimum-cycle"
          label="Minimum cycle time"
          unit="seconds"
          hint="0 to 3600. A shorter play doesn't count as a cycle, so a turn accepted by mistake costs nothing. Also applies to plays going on now."
          value={minimumCycleSeconds}
          min={0}
          max={3600}
          required
          onChange={(event) => setMinimumCycleSeconds(event.target.value)}
        />
        <NumberField
          id="activity-coins"
          label="Reward per cycle"
          unit={currencyName}
          hint={`0 to 1,000,000. Leave it empty for the default from Settings${
            defaultCoins === undefined ? '' : `, now ${defaultCoins.toLocaleString()}`
          }. Only players with the meta-game on earn it.`}
          value={coinsPerCycle}
          placeholder={defaultCoins === undefined ? undefined : String(defaultCoins)}
          min={0}
          max={1000000}
          onChange={(event) => setCoinsPerCycle(event.target.value)}
        />
      </form>
    </Sheet>
  )
}
