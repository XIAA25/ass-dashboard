import { useState } from 'react'
import { useNavigate } from 'react-router'
import { nextLevel, sortAchievements, SORT_WORDS, type AchievementSort } from '../achievements/sorting'
import { progressSubject, progressWords } from '../achievements/words'
import { useMyAchievements } from '../api/achievements'
import { useMe } from '../api/auth'
import { useBranding } from '../api/branding'
import { toUserMessage } from '../api/errors'
import { isAdmin, type AchievementProgress } from '../api/types'
import { MetaGameSheet } from '../components/MetaGameSheet'
import { Button, Card, ErrorMessage, ProgressBar, SelectField, Spinner } from '../components/ui'
import { DEFAULT_BRANDING } from '../theme/branding'
import { PrestigeCard } from './PrestigeCard'

const SORTS = (Object.keys(SORT_WORDS) as AchievementSort[]).map((value) => ({
  value,
  label: SORT_WORDS[value],
}))

/** A player's own achievements (DESIGN.md, Achievements): the balance, and every achievement with its progress. */
export function AchievementsPage() {
  const me = useMe().data
  const optedIn = me?.metaGameOptIn ?? false
  const mine = useMyAchievements(optedIn)
  const { currencyName } = useBranding().data ?? DEFAULT_BRANDING
  const navigate = useNavigate()
  const [sort, setSort] = useState<AchievementSort>('closest')
  const [metaGameOpen, setMetaGameOpen] = useState(false)

  return (
    <div className="flex max-w-[720px] flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h1 className="text-[28px] font-bold">Achievements</h1>
          {optedIn && mine.data && (
            <p className="text-[15px] text-fg-muted">
              You have{' '}
              <span className="font-semibold text-fg">
                {mine.data.balance.toLocaleString()} {currencyName}
              </span>
              .
            </p>
          )}
        </div>
        {me && isAdmin(me) && (
          <Button variant="secondary" onClick={() => navigate('/admin/achievements')}>
            Manage
          </Button>
        )}
      </div>

      {!optedIn ? (
        <Card className="flex flex-col items-start gap-4">
          <p className="text-[15px] text-fg-muted">
            The meta-game is off, so you unlock no achievements for now.
          </p>
          <Button onClick={() => setMetaGameOpen(true)}>Turn on the meta-game</Button>
        </Card>
      ) : mine.data ? (
        mine.data.achievements.length === 0 ? (
          <Card>
            <p className="text-[15px] text-fg-subtle">There are no achievements yet.</p>
          </Card>
        ) : (
          <>
            {(mine.data.prestige.timesPrestiged > 0 ||
              mine.data.achievements.some((progress) => progress.resetsAfterPrestige)) && (
              <PrestigeCard progress={mine.data.prestige} currencyName={currencyName} />
            )}
            <SelectField
              id="achievements-sort"
              label="Sort by"
              options={SORTS}
              value={sort}
              onChange={(event) => setSort(event.target.value as AchievementSort)}
            />
            <Card>
              <ul aria-label="Your achievements" className="-my-2 flex flex-col divide-y divide-border">
                {sortAchievements(mine.data.achievements, sort).map((progress) => (
                  <ProgressRow
                    key={`${progress.ruleId}-${progress.activityId}`}
                    progress={progress}
                    currencyName={currencyName}
                  />
                ))}
              </ul>
            </Card>
          </>
        )
      ) : mine.isError ? (
        <ErrorMessage>{toUserMessage(mine.error)}</ErrorMessage>
      ) : (
        <Spinner />
      )}
      {metaGameOpen && <MetaGameSheet optedIn={optedIn} onClose={() => setMetaGameOpen(false)} />}
    </div>
  )
}

function ProgressRow({ progress, currencyName }: { progress: AchievementProgress; currencyName: string }) {
  const next = nextLevel(progress)
  const unlocked = progress.levels.filter((level) => level.unlockedAt !== null)
  const words = next && progressWords(progress.value, next.threshold, progress.statistic)
  return (
    <li className="flex flex-col gap-2 py-3.5">
      <div className="flex items-baseline justify-between gap-3">
        <span className="min-w-0 text-[15px] font-semibold text-fg">{progress.name}</span>
        {next && (
          <span className="shrink-0 text-[13px] font-semibold text-secondary-ink">
            +{next.reward.toLocaleString()} {currencyName}
          </span>
        )}
      </div>
      <div className="flex items-baseline justify-between gap-3 text-[13px] text-fg-subtle">
        <span className="min-w-0">{progressSubject(progress)}</span>
        <span className="shrink-0">
          {words ?? (progress.resetsAfterPrestige ? 'Nothing left this run' : 'Nothing left to unlock')}
        </span>
      </div>
      {next && words && (
        <ProgressBar
          label={`${progress.name}, ${progressSubject(progress)}`}
          value={progress.value}
          max={next.threshold}
          text={words}
        />
      )}
      {unlocked.length > 0 && (
        <p className="text-[13px] text-fg-muted">
          Unlocked: {unlocked.map((level) => level.threshold.toLocaleString()).join(' / ')}
        </p>
      )}
    </li>
  )
}
