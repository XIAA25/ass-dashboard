import { useQueryClient } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { activityKeys, createActivity, updateActivity } from '../api/activities'
import { boardKeys } from '../api/board'
import { useBranding } from '../api/branding'
import { toUserMessage } from '../api/errors'
import { useQueueSettings } from '../api/settings'
import type { Activity } from '../api/types'
import { Button, ErrorMessage, Popup, TextField } from '../components/ui'
import { DEFAULT_BRANDING } from '../theme/branding'

const WHOLE_NUMBER = /^\d+$/

/**
 * Adds an activity, or edits one (DESIGN.md, Lists to manage). On/off is not here: it is the switch in the list, and
 * saving keeps it as it is. The backend checks the name and the ranges again and words any refusal.
 */
export function ActivityPopup({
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
      // Awaited, so the list already shows the change when the popup closes.
      await queryClient.invalidateQueries({ queryKey: activityKeys.all })
      onClose()
    } catch (failure) {
      setError(failure)
      setBusy(false)
    }
  }

  return (
    <Popup
      title={activity ? activity.name : 'Add an activity'}
      detail={activity && 'Edit this activity'}
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-[22px]">
        <TextField
          id="activity-name"
          label="Name"
          value={name}
          maxLength={50}
          required
          autoComplete="off"
          onChange={(event) => setName(event.target.value)}
        />
        <TextField
          id="activity-capacity"
          label="Seats"
          type="number"
          inputMode="numeric"
          hint={
            belowTakenSeats
              ? `${takenSeats} seats are taken now. Nobody is removed: new turns wait until enough seats are free.`
              : undefined
          }
          value={capacity}
          min={1}
          max={100}
          required
          onChange={(event) => setCapacity(event.target.value)}
        />
        <TextField
          id="activity-minimum-cycle"
          label="Shortest play that counts, in seconds"
          type="number"
          inputMode="numeric"
          value={minimumCycleSeconds}
          min={0}
          max={3600}
          required
          onChange={(event) => setMinimumCycleSeconds(event.target.value)}
        />
        <TextField
          id="activity-coins"
          label={`${currencyName.charAt(0).toUpperCase()}${currencyName.slice(1)} per cycle`}
          type="number"
          inputMode="numeric"
          hint={
            defaultCoins === undefined ? undefined : `Empty: ${defaultCoins.toLocaleString()}, from Settings.`
          }
          value={coinsPerCycle}
          min={0}
          max={1000000}
          onChange={(event) => setCoinsPerCycle(event.target.value)}
        />
        {error !== null && <ErrorMessage>{toUserMessage(error)}</ErrorMessage>}
        <Button type="submit" disabled={busy || !complete}>
          {activity ? 'Save' : 'Add the activity'}
        </Button>
      </form>
    </Popup>
  )
}
