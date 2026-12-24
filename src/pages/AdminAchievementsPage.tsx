import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { achievementKeys, updateAchievementRule, useAchievementRules } from '../api/achievements'
import { useActivities } from '../api/activities'
import { toUserMessage } from '../api/errors'
import type { AchievementRule, Activity } from '../api/types'
import { isGiven, ruleSentence } from '../achievements/words'
import { Button, ErrorMessage, List, ListRow, Page, Spinner, Switch } from '../components/ui'
import { AchievementPopup } from './AchievementPopup'
import { GiveAchievementPopup } from './GiveAchievementPopup'

/** The admin's list of achievements (DESIGN.md, Lists to manage): add, edit, switch on and off. Never deleted. */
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
    <Page
      title="Achievements"
      action={
        <Button variant="add" disabled={!activities.data} onClick={() => setEditing('new')}>
          Add an achievement
        </Button>
      }
    >
      {error !== null && <ErrorMessage>{toUserMessage(error)}</ErrorMessage>}
      {rules.data && activities.data ? (
        list.length === 0 ? (
          <p className="text-[15px] text-fg-subtle">No achievements yet. Add the first one.</p>
        ) : (
          <List label="Achievements">
            {list.map((rule) => (
              <ListRow
                key={rule.id}
                title={rule.name}
                detail={describe(rule, activities.data)}
                muted={!rule.enabled}
                onSelect={() => setEditing(rule.id)}
                trailing={
                  <>
                    {isGiven(rule.statistic) && rule.enabled && (
                      <Button
                        variant="text"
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
          </List>
        )
      ) : failure ? (
        <ErrorMessage>{toUserMessage(failure)}</ErrorMessage>
      ) : (
        <Spinner />
      )}

      {(editing === 'new' || edited) && activities.data && (
        <AchievementPopup rule={edited} activities={activities.data} onClose={() => setEditing(null)} />
      )}
      {giving && <GiveAchievementPopup rule={giving} onClose={() => setGivingId(null)} />}
    </Page>
  )
}

/** The rule in words: "3 cycles on maimai, resets after prestige". */
function describe(rule: AchievementRule, activities: Activity[]): string {
  return [
    ruleSentence(rule, activities),
    rule.resetsAfterPrestige && 'resets after prestige',
    rule.secret && 'secret',
    !rule.enabled && 'off',
  ]
    .filter(Boolean)
    .join(', ')
}
