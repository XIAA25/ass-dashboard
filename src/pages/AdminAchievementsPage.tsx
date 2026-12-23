import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { achievementKeys, updateAchievementRule, useAchievementRules } from '../api/achievements'
import { useActivities } from '../api/activities'
import { toUserMessage } from '../api/errors'
import type { AchievementRule } from '../api/types'
import { isGiven, ruleSentence } from '../achievements/words'
import { Button, Card, ErrorMessage, ListRow, Spinner, Switch } from '../components/ui'
import { AchievementFormSheet } from './AchievementFormSheet'
import { GiveAchievementSheet } from './GiveAchievementSheet'

/** The admin's list of achievements (DESIGN.md, Admin pages): add, edit, switch on and off. Never deleted. */
export function AdminAchievementsPage() {
  const rules = useAchievementRules()
  const activities = useActivities()
  const queryClient = useQueryClient()
  const [editing, setEditing] = useState<number | 'new' | null>(null)
  const [givingId, setGivingId] = useState<number | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<unknown>(null)

  const list = rules.data ?? []
  const edited = list.find((rule) => rule.id === editing) ?? null
  const giving = list.find((rule) => rule.id === givingId)
  const failure = rules.error ?? activities.error

  async function setEnabled(rule: AchievementRule, enabled: boolean) {
    setBusy(true)
    setError(null)
    try {
      await updateAchievementRule(rule.id, { ...rule, enabled })
    } catch (failed) {
      setError(failed)
    } finally {
      await queryClient.invalidateQueries({ queryKey: achievementKeys.rules })
      setBusy(false)
    }
  }

  return (
    <div className="flex max-w-[720px] flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h1 className="text-[28px] font-bold">Manage achievements</h1>
          <p className="text-[15px] text-fg-muted">What players can unlock, and what it pays.</p>
        </div>
        <Button disabled={!activities.data} onClick={() => setEditing('new')}>
          Add an achievement
        </Button>
      </div>
      {error !== null && <ErrorMessage>{toUserMessage(error)}</ErrorMessage>}
      {rules.data && activities.data ? (
        <Card>
          {list.length === 0 ? (
            <p className="text-[15px] text-fg-subtle">No achievements yet. Add the first one.</p>
          ) : (
            <ul aria-label="Achievements" className="-my-2 flex flex-col divide-y divide-border">
              {list.map((rule) => (
                <ListRow
                  key={rule.id}
                  title={rule.name}
                  detail={`${rule.enabled ? '' : 'Off · '}${ruleSentence(rule, activities.data)} · pays ${rule.levels
                    .map((level) => level.reward)
                    .join(
                      ' / ',
                    )}${rule.resetsAfterPrestige ? ' · resets after prestige' : ''}${rule.secret ? ' · secret' : ''}`}
                  muted={!rule.enabled}
                  onSelect={() => setEditing(rule.id)}
                  trailing={
                    <>
                      {isGiven(rule.statistic) && rule.enabled && (
                        <Button
                          variant="secondary"
                          aria-label={`Give ${rule.name}`}
                          onClick={() => setGivingId(rule.id)}
                        >
                          Give
                        </Button>
                      )}
                      <Switch
                        label={rule.name}
                        checked={rule.enabled}
                        disabled={busy}
                        onChange={(enabled) => void setEnabled(rule, enabled)}
                      />
                    </>
                  }
                />
              ))}
            </ul>
          )}
        </Card>
      ) : failure ? (
        <ErrorMessage>{toUserMessage(failure)}</ErrorMessage>
      ) : (
        <Spinner />
      )}

      {(editing === 'new' || edited) && activities.data && (
        <AchievementFormSheet rule={edited} activities={activities.data} onClose={() => setEditing(null)} />
      )}
      {giving && <GiveAchievementSheet rule={giving} onClose={() => setGivingId(null)} />}
    </div>
  )
}
