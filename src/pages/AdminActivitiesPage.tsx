import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { activityKeys, updateActivity, useActivities } from '../api/activities'
import { boardKeys, useBoard } from '../api/board'
import { useBranding } from '../api/branding'
import { toUserMessage } from '../api/errors'
import type { Activity } from '../api/types'
import { Banner, Button, Card, ErrorMessage, ListRow, Sheet, Spinner, Switch } from '../components/ui'
import { DEFAULT_BRANDING } from '../theme/branding'
import { ActivityFormSheet } from './ActivityFormSheet'

/**
 * The admin's list of activities (DESIGN.md, Admin pages): add, edit, switch on and off. There is no delete: the
 * history refers to activities, so they are only switched off (queue spec Q-D5).
 */
export function AdminActivitiesPage() {
  const activities = useActivities()
  // The board says who is on each activity and whether the queues are paused (edits are then refused, Q-D10).
  const board = useBoard().data
  const queryClient = useQueryClient()
  const { currencyName } = useBranding().data ?? DEFAULT_BRANDING
  const [editing, setEditing] = useState<number | 'new' | null>(null)
  const [confirmingOff, setConfirmingOff] = useState<number | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<unknown>(null)

  const paused = board !== undefined && board.pausedSince !== null
  const list = activities.data ?? []
  const edited = list.find((activity) => activity.id === editing) ?? null
  const switchingOff = list.find((activity) => activity.id === confirmingOff)

  /** Who is on an activity now. An activity that is off is not on the board: nobody is on it. */
  function usage(id: number) {
    const queue = board?.activities.find((activity) => activity.id === id)
    return {
      playing: queue?.playing.length ?? 0,
      offered: queue?.offered.length ?? 0,
      waiting: queue?.waiting.length ?? 0,
    }
  }

  async function setEnabled(activity: Activity, enabled: boolean) {
    setBusy(true)
    setError(null)
    try {
      await updateActivity({ ...activity, enabled })
    } catch (failure) {
      setError(failure)
    } finally {
      void queryClient.invalidateQueries({ queryKey: boardKeys.board })
      await queryClient.invalidateQueries({ queryKey: activityKeys.all })
      setBusy(false)
    }
  }

  // Switching off ends plays and empties the queue: it asks first, but only when someone is affected.
  function handleSwitch(activity: Activity, enabled: boolean) {
    const { playing, offered, waiting } = usage(activity.id)
    if (!enabled && playing + offered + waiting > 0) setConfirmingOff(activity.id)
    else void setEnabled(activity, enabled)
  }

  return (
    <div className="flex max-w-[720px] flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h1 className="text-[28px] font-bold">Activities</h1>
          <p className="text-[15px] text-fg-muted">
            What people can queue for. Players see the ones that are on.
          </p>
        </div>
        <Button onClick={() => setEditing('new')}>Add an activity</Button>
      </div>
      {paused && (
        <Banner tone="warning">
          The queues are paused: activities can't be changed until they resume. You can still add one.
        </Banner>
      )}
      {error !== null && <ErrorMessage>{toUserMessage(error)}</ErrorMessage>}
      {activities.isPending ? (
        <Spinner />
      ) : activities.isError && !activities.data ? (
        <ErrorMessage>{toUserMessage(activities.error)}</ErrorMessage>
      ) : (
        <Card>
          {list.length === 0 ? (
            <p className="text-[15px] text-fg-subtle">No activities yet. Add the first one.</p>
          ) : (
            <ul aria-label="Activities" className="-my-2 flex flex-col divide-y divide-border">
              {list.map((activity) => (
                <ListRow
                  key={activity.id}
                  title={activity.name}
                  detail={describe(activity, currencyName)}
                  muted={!activity.enabled}
                  disabled={paused}
                  onSelect={() => setEditing(activity.id)}
                  trailing={
                    <Switch
                      label={activity.name}
                      checked={activity.enabled}
                      disabled={paused || busy}
                      onChange={(enabled) => handleSwitch(activity, enabled)}
                    />
                  }
                />
              ))}
            </ul>
          )}
        </Card>
      )}

      {(editing === 'new' || edited) && (
        <ActivityFormSheet
          activity={edited}
          takenSeats={edited ? usage(edited.id).playing + usage(edited.id).offered : 0}
          onClose={() => setEditing(null)}
        />
      )}
      {switchingOff && (
        <Sheet
          title={`Switch off ${switchingOff.name}?`}
          onClose={() => setConfirmingOff(null)}
          footer={
            <>
              <Button
                variant="danger"
                size="lg"
                onClick={() => {
                  setConfirmingOff(null)
                  void setEnabled(switchingOff, false)
                }}
              >
                Switch it off
              </Button>
              <Button variant="ghost" onClick={() => setConfirmingOff(null)}>
                Keep it on
              </Button>
            </>
          }
        >
          <p className="pb-2 text-[15px] text-fg-muted">{switchOffEffect(usage(switchingOff.id))}</p>
        </Sheet>
      )}
    </div>
  )
}

function describe(
  { capacity, minimumCycleSeconds, coinsPerCycle, enabled }: Activity,
  currencyName: string,
): string {
  const seats = capacity === 1 ? '1 seat' : `${capacity} seats`
  const cycle =
    minimumCycleSeconds === 0
      ? 'every play counts as a cycle'
      : `counts as a cycle after ${minimumCycleSeconds} s`
  // Only an amount of its own: the default would be the same on every line.
  const reward = coinsPerCycle === null ? '' : ` · pays ${coinsPerCycle.toLocaleString()} ${currencyName}`
  return `${enabled ? '' : 'Off · '}${seats} · ${cycle}${reward}`
}

/** What switching off does to the people on the activity now, for example "2 plays end and 1 player leaves...". */
function switchOffEffect({
  playing,
  offered,
  waiting,
}: {
  playing: number
  offered: number
  waiting: number
}): string {
  const inLine = offered + waiting
  const effects = [
    playing > 0 && (playing === 1 ? '1 play ends' : `${playing} plays end`),
    inLine > 0 && (inLine === 1 ? '1 player leaves the queue' : `${inLine} players leave the queue`),
  ].filter(Boolean)
  // Everyone can leave while the question is open: the board keeps being read.
  return effects.length === 0 ? 'Nobody is on it any more.' : `${effects.join(' and ')}.`
}
