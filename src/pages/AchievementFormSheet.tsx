import { useQueryClient } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import {
  achievementKeys,
  createAchievementRule,
  updateAchievementRule,
  useAchievementPreview,
} from '../api/achievements'
import { useBranding } from '../api/branding'
import { toUserMessage } from '../api/errors'
import type {
  AchievementPreview,
  AchievementRule,
  AchievementScope,
  AchievementStatistic,
  Activity,
} from '../api/types'
import {
  isGiven,
  isResettable,
  isScoped,
  ruleSentence,
  SCOPE_WORDS,
  STATISTIC_WORDS,
} from '../achievements/words'
import { useDebounced } from '../lib/useDebounced'
import { DEFAULT_BRANDING } from '../theme/branding'
import {
  Button,
  CloseIcon,
  ErrorMessage,
  IconButton,
  SelectField,
  Sheet,
  Switch,
  TextField,
} from '../components/ui'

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
  /** Somebody has this level: it stays, and only its reward can change. */
  fixed: boolean
}

const EMPTY_LEVEL: LevelFields = { threshold: '', reward: '', fixed: false }

/**
 * Adds an achievement, or edits one (DESIGN.md, Admin pages): the parts of a sentence, and the sentence they make.
 * On/off is the switch in the list. Before saving, the backend says what it unlocks and pays: that can't be undone. It
 * also checks everything again and words any refusal.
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
  // Kept too while a statistic that never resets is chosen.
  const [resets, setResets] = useState(rule?.resetsAfterPrestige ?? false)
  const [secret, setSecret] = useState(rule?.secret ?? false)
  const [levels, setLevels] = useState<LevelFields[]>(
    rule?.levels.map((level) => ({
      threshold: String(level.threshold),
      reward: String(level.reward),
      fixed: rule.unlockedThresholds.includes(level.threshold),
    })) ?? [EMPTY_LEVEL],
  )
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<unknown>(null)
  const { currencyName } = useBranding().data ?? DEFAULT_BRANDING

  const given = isGiven(statistic)
  const scoped = isScoped(statistic)
  const repeatable = isResettable(statistic) && resets
  const oneActivity = scoped && scope === 'ONE_ACTIVITY'
  // One the admin gives only has a reward. The other levels are kept, so switching back loses nothing.
  const usedLevels = given ? [{ ...levels[0], threshold: '1' }] : levels
  const levelsComplete = usedLevels.every(
    (level) => POSITIVE_NUMBER.test(level.threshold) && POSITIVE_NUMBER.test(level.reward),
  )
  const complete = name.trim() !== '' && levelsComplete && (!oneActivity || activityId !== null)
  const fields = {
    name,
    statistic,
    scope: scoped ? scope : null,
    activityId: oneActivity ? activityId : null,
    resetsAfterPrestige: repeatable,
    secret: !repeatable && secret,
    levels: usedLevels.map((level) => ({ threshold: Number(level.threshold), reward: Number(level.reward) })),
  }

  // As text, because two objects with the same content are not equal, and the wait would start over on every render.
  const wanted = complete ? JSON.stringify(fields) : null
  const settled = useDebounced(wanted)
  const preview = useAchievementPreview(
    rule?.id ?? null,
    settled === null || given ? null : JSON.parse(settled),
  )
  const previewing = wanted !== settled || preview.isFetching
  const somebodyHasIt = rule !== null && rule.unlockedThresholds.length > 0

  function changeLevel(index: number, change: Partial<LevelFields>) {
    setLevels(levels.map((level, position) => (position === index ? { ...level, ...change } : level)))
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setBusy(true)
    setError(null)
    try {
      if (rule) await updateAchievementRule(rule.id, { ...fields, enabled: rule.enabled })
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
          <Button type="submit" form={FORM_ID} size="lg" disabled={busy || !complete || previewing}>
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
        {somebodyHasIt && (
          <p className="rounded-xl bg-surface-2 px-3 py-2.5 text-[13px] text-fg-muted">
            Players already have this achievement, so what it counts and the levels they unlocked are fixed. A
            new reward only counts for later unlocks.
          </p>
        )}
        <SelectField
          id="achievement-statistic"
          label="What counts"
          options={STATISTICS}
          disabled={somebodyHasIt}
          value={statistic}
          onChange={(event) => setStatistic(event.target.value as AchievementStatistic)}
        />
        {scoped && (
          <SelectField
            id="achievement-scope"
            label="Where"
            options={SCOPES}
            disabled={somebodyHasIt}
            hint={SCOPE_HINTS[scope]}
            value={scope}
            onChange={(event) => setScope(event.target.value as AchievementScope)}
          />
        )}
        {oneActivity && (
          <SelectField
            id="achievement-activity"
            label="Activity"
            disabled={somebodyHasIt}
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
        {isResettable(statistic) && (
          <div className="flex items-center justify-between gap-3">
            <div className="flex flex-col gap-1">
              <h3 className="text-[13px] font-semibold text-fg-muted">Resets after prestige</h3>
              <p className="text-[13px] text-fg-subtle">
                {resets
                  ? 'Counts since the player’s last prestige, can be unlocked again after each one, and counts towards the next.'
                  : 'Permanent: counts everything a player ever did, and is unlocked once.'}
              </p>
            </div>
            <Switch
              label="Resets after prestige"
              checked={resets}
              disabled={somebodyHasIt}
              onChange={setResets}
            />
          </div>
        )}
        {!repeatable && (
          <div className="flex items-center justify-between gap-3">
            <div className="flex flex-col gap-1">
              <h3 className="text-[13px] font-semibold text-fg-muted">Secret</h3>
              <p className="text-[13px] text-fg-subtle">
                {secret
                  ? 'Players see that there is one, but only who unlocks it sees what it is.'
                  : 'Everyone sees what it is.'}
              </p>
            </div>
            <Switch label="Secret" checked={secret} onChange={setSecret} />
          </div>
        )}
        {given && (
          <TextField
            id="achievement-given-reward"
            label="Reward"
            type="number"
            inputMode="numeric"
            min={1}
            required
            value={levels[0].reward}
            onChange={(event) => changeLevel(0, { reward: event.target.value })}
          />
        )}
        {!given && (
          <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-1">
              <h3 className="text-[13px] font-semibold text-fg-muted">Levels</h3>
              <p className="text-[13px] text-fg-subtle">
                Each level is unlocked on its own and pays its reward. Rewards in the hundreds work best:
                later bonuses of 1% then make a difference.
              </p>
            </div>
            {levels.map((level, index) => (
              // Levels have no id of their own, and every field is controlled: the position is enough.
              <div
                key={index}
                role="group"
                aria-label={`Level ${index + 1}`}
                className="flex items-end gap-2"
              >
                <div className="min-w-0 flex-1">
                  <TextField
                    id={`achievement-threshold-${index}`}
                    label="Reach"
                    type="number"
                    inputMode="numeric"
                    min={1}
                    required
                    disabled={level.fixed}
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
                  disabled={levels.length === 1 || level.fixed}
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
        )}
        {complete && (
          <div role="status" className="flex flex-col gap-1 rounded-xl bg-secondary-soft px-3 py-2.5 text-fg">
            <p className="text-[15px]">{ruleSentence(fields, activities)}.</p>
            {given ? (
              <p className="text-[13px]">Nobody unlocks this by themselves: choose “Give” in the list.</p>
            ) : previewing ? (
              <p className="text-[13px]">Checking who already reached it…</p>
            ) : (
              // Refused, for example two equal levels: saving shows the reason.
              preview.data && (
                <p className="text-[13px]">
                  {previewSentence(preview.data, rule === null || rule.enabled, currencyName)}
                </p>
              )
            )}
          </div>
        )}
      </form>
    </Sheet>
  )
}

function previewSentence(
  { achievements, players, reward }: AchievementPreview,
  enabled: boolean,
  currencyName: string,
): string {
  const when = enabled ? 'Saving' : 'Switching it on'
  if (achievements === 0) return `${when} unlocks nothing yet: nobody has reached a new level.`
  return (
    `${when} unlocks ${achievements.toLocaleString()} ${achievements === 1 ? 'achievement' : 'achievements'} at once ` +
    `for ${players.toLocaleString()} ${players === 1 ? 'player' : 'players'}, and pays ` +
    `${reward.toLocaleString()} ${currencyName} in total. This can't be undone.`
  )
}
