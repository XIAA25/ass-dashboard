import { useQueryClient } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { achievementKeys, createAchievementRule, updateAchievementRule } from '../api/achievements'
import { toUserMessage } from '../api/errors'
import type { AchievementRule, AchievementScope, AchievementStatistic, Activity } from '../api/types'
import { ruleSentence, SCOPE_WORDS, STATISTIC_WORDS } from '../achievements/words'
import { Button, CloseIcon, ErrorMessage, IconButton, SelectField, Sheet, TextField } from '../components/ui'

const FORM_ID = 'achievement-form'
const POSITIVE_NUMBER = /^[1-9]\d*$/
const MAX_LEVELS = 20

const STATISTICS = (Object.keys(STATISTIC_WORDS) as AchievementStatistic[]).map((value) => ({
  value,
  label: STATISTIC_WORDS[value],
}))
const SCOPES = (Object.keys(SCOPE_WORDS) as AchievementScope[]).map((value) => ({
  value,
  // On its own, not inside the sentence: it starts with a capital.
  label: SCOPE_WORDS[value].charAt(0).toUpperCase() + SCOPE_WORDS[value].slice(1),
}))

const SCOPE_HINTS: Record<AchievementScope, string> = {
  ANY_ACTIVITY: 'Each activity separately, new ones included: one achievement per level on every activity.',
  ONE_ACTIVITY: 'Only the activity you choose.',
  ALL_ACTIVITIES: 'One total over every activity.',
}

/** The numbers as typed: strings, so a field can be emptied while editing. */
interface LevelFields {
  threshold: string
  reward: string
}

const EMPTY_LEVEL: LevelFields = { threshold: '', reward: '' }

/**
 * Adds an achievement, or edits one (DESIGN.md, Admin pages): the parts of a sentence, and the sentence they make.
 * On/off is the switch in the list. The backend checks everything again and words any refusal.
 */
export function AchievementFormSheet({
  rule,
  activities,
  onClose,
}: {
  /** The achievement to edit; null adds a new one. */
  rule: AchievementRule | null
  activities: Activity[]
  onClose: () => void
}) {
  const queryClient = useQueryClient()
  const [name, setName] = useState(rule?.name ?? '')
  const [statistic, setStatistic] = useState<AchievementStatistic>(rule?.statistic ?? 'CYCLES')
  // Kept while a statistic without activities is chosen, so switching back loses nothing.
  const [scope, setScope] = useState<AchievementScope>(rule?.scope ?? 'ANY_ACTIVITY')
  const [activityId, setActivityId] = useState<number | null>(rule?.activityId ?? null)
  const [levels, setLevels] = useState<LevelFields[]>(
    rule?.levels.map((level) => ({ threshold: String(level.threshold), reward: String(level.reward) })) ?? [
      EMPTY_LEVEL,
    ],
  )
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<unknown>(null)

  const scoped = statistic !== 'DIFFERENT_ACTIVITIES'
  const oneActivity = scoped && scope === 'ONE_ACTIVITY'
  const levelsComplete = levels.every(
    (level) => POSITIVE_NUMBER.test(level.threshold) && POSITIVE_NUMBER.test(level.reward),
  )
  const complete = name.trim() !== '' && levelsComplete && (!oneActivity || activityId !== null)
  const fields = {
    name,
    statistic,
    scope: scoped ? scope : null,
    activityId: oneActivity ? activityId : null,
    levels: levels.map((level) => ({ threshold: Number(level.threshold), reward: Number(level.reward) })),
  }

  function changeLevel(index: number, change: Partial<LevelFields>) {
    setLevels(levels.map((level, position) => (position === index ? { ...level, ...change } : level)))
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setBusy(true)
    setError(null)
    try {
      if (rule) await updateAchievementRule({ ...rule, ...fields })
      else await createAchievementRule(fields)
      // Awaited, so the list already shows the change when the sheet closes.
      await queryClient.invalidateQueries({ queryKey: achievementKeys.rules })
      onClose()
    } catch (failure) {
      setError(failure)
      setBusy(false)
    }
  }

  return (
    <Sheet
      title={rule ? `Edit ${rule.name}` : 'Add an achievement'}
      onClose={onClose}
      footer={
        <>
          {error !== null && <ErrorMessage>{toUserMessage(error)}</ErrorMessage>}
          <Button type="submit" form={FORM_ID} size="lg" disabled={busy || !complete}>
            {rule ? 'Save changes' : 'Add the achievement'}
          </Button>
        </>
      }
    >
      <form id={FORM_ID} onSubmit={handleSubmit} className="flex flex-col gap-5 pb-2">
        <TextField
          id="achievement-name"
          label="Name"
          value={name}
          maxLength={80}
          required
          autoComplete="off"
          onChange={(event) => setName(event.target.value)}
        />
        <SelectField
          id="achievement-statistic"
          label="What counts"
          options={STATISTICS}
          value={statistic}
          onChange={(event) => setStatistic(event.target.value as AchievementStatistic)}
        />
        {scoped && (
          <SelectField
            id="achievement-scope"
            label="Where"
            options={SCOPES}
            hint={SCOPE_HINTS[scope]}
            value={scope}
            onChange={(event) => setScope(event.target.value as AchievementScope)}
          />
        )}
        {oneActivity && (
          <SelectField
            id="achievement-activity"
            label="Activity"
            // The ones that are on, and the chosen one even when it is off.
            options={[
              { value: '', label: 'Choose an activity' },
              ...activities
                .filter((activity) => activity.enabled || activity.id === activityId)
                .map((activity) => ({ value: String(activity.id), label: activity.name })),
            ]}
            value={activityId ?? ''}
            onChange={(event) => setActivityId(event.target.value === '' ? null : Number(event.target.value))}
          />
        )}
        <div className="flex flex-col gap-3">
          <div className="flex flex-col gap-1">
            <h3 className="text-[13px] font-semibold text-fg-muted">Levels</h3>
            <p className="text-[13px] text-fg-subtle">
              Each level is unlocked on its own and pays its reward. Rewards in the hundreds work best: later
              bonuses of 1% then make a difference.
            </p>
          </div>
          {levels.map((level, index) => (
            // Levels have no id of their own, and every field is controlled: the position is enough.
            <div key={index} role="group" aria-label={`Level ${index + 1}`} className="flex items-end gap-2">
              <div className="min-w-0 flex-1">
                <TextField
                  id={`achievement-threshold-${index}`}
                  label="Reach"
                  type="number"
                  inputMode="numeric"
                  min={1}
                  required
                  value={level.threshold}
                  onChange={(event) => changeLevel(index, { threshold: event.target.value })}
                />
              </div>
              <div className="min-w-0 flex-1">
                <TextField
                  id={`achievement-reward-${index}`}
                  label="Reward"
                  type="number"
                  inputMode="numeric"
                  min={1}
                  required
                  value={level.reward}
                  onChange={(event) => changeLevel(index, { reward: event.target.value })}
                />
              </div>
              <IconButton
                type="button"
                label={`Remove level ${index + 1}`}
                disabled={levels.length === 1}
                onClick={() => setLevels(levels.filter((_, position) => position !== index))}
              >
                <CloseIcon size={18} />
              </IconButton>
            </div>
          ))}
          {levels.length < MAX_LEVELS && (
            <Button type="button" variant="secondary" onClick={() => setLevels([...levels, EMPTY_LEVEL])}>
              Add a level
            </Button>
          )}
        </div>
        {complete && (
          <p role="status" className="rounded-xl bg-secondary-soft px-3 py-2.5 text-[15px] text-fg">
            {ruleSentence(fields, activities)}.
          </p>
        )}
      </form>
    </Sheet>
  )
}
