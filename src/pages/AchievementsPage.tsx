import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { nextLevel, sortAchievements, SORT_WORDS, type AchievementSort } from '../achievements/sorting'
import { counted, progressSubject, progressWords, unlockedWords } from '../achievements/words'
import { useMyAchievements } from '../api/achievements'
import { useMe } from '../api/auth'
import { useBranding } from '../api/branding'
import { toUserMessage } from '../api/errors'
import { isAdmin, type AchievementProgress, type PlayerAchievements } from '../api/types'
import { MetaGameSheet } from '../components/MetaGameSheet'
import { Button, Card, ErrorMessage, ProgressBar, SelectField, Spinner, TabLinks } from '../components/ui'
import { formatCoins } from '../lib/coins'
import { DEFAULT_BRANDING } from '../theme/branding'
import { Leaderboard } from './Leaderboard'
import { PrestigeCard } from './PrestigeCard'

const SORTS = (Object.keys(SORT_WORDS) as AchievementSort[]).map((value) => ({
  value,
  label: SORT_WORDS[value],
}))

/** The achievements (DESIGN.md): the balance, then the player's own with their progress, or everyone's leaderboard. */
export function AchievementsPage() {
  const me = useMe().data
  const optedIn = me?.metaGameOptIn ?? false
  const mine = useMyAchievements(optedIn)
  const { currencyName } = useBranding().data ?? DEFAULT_BRANDING
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const onLeaderboard = searchParams.get('tab') === 'leaderboard'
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
                {formatCoins(mine.data.balance)} {currencyName}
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
      ) : (
        <>
          <TabLinks
            label="Achievements"
            tabs={[
              { to: '/achievements', label: 'Mine', current: !onLeaderboard },
              { to: '/achievements?tab=leaderboard', label: 'Leaderboard', current: onLeaderboard },
            ]}
          />
          {onLeaderboard ? (
            <Leaderboard by={searchParams.get('by')} myId={me?.id} />
          ) : mine.data ? (
            <MyAchievements mine={mine.data} currencyName={currencyName} />
          ) : mine.isError ? (
            <ErrorMessage>{toUserMessage(mine.error)}</ErrorMessage>
          ) : (
            <Spinner />
          )}
        </>
      )}
      {metaGameOpen && <MetaGameSheet optedIn={optedIn} onClose={() => setMetaGameOpen(false)} />}
    </div>
  )
}

function MyAchievements({ mine, currencyName }: { mine: PlayerAchievements; currencyName: string }) {
  const [sort, setSort] = useState<AchievementSort>('closest')
  const { achievements, prestige, secretsLeft } = mine
  return (
    <>
      {(prestige.timesPrestiged > 0 || achievements.some((progress) => progress.resetsAfterPrestige)) && (
        <PrestigeCard progress={prestige} currencyName={currencyName} />
      )}
      {achievements.length === 0 ? (
        <Card>
          <p className="text-[15px] text-fg-subtle">
            {secretsLeft === 0 ? 'There are no achievements yet.' : 'You have no achievements to show yet.'}
          </p>
        </Card>
      ) : (
        <>
          <SelectField
            id="achievements-sort"
            label="Sort by"
            options={SORTS}
            value={sort}
            onChange={(event) => setSort(event.target.value as AchievementSort)}
          />
          <Card>
            <ul aria-label="Your achievements" className="-my-2 flex flex-col divide-y divide-border">
              {sortAchievements(achievements, sort).map((progress) => (
                <ProgressRow
                  key={`${progress.ruleId}-${progress.activityId}`}
                  progress={progress}
                  currencyName={currencyName}
                />
              ))}
            </ul>
          </Card>
        </>
      )}
      {secretsLeft > 0 && (
        <p className="text-[15px] text-fg-muted">
          {counted(secretsLeft, 'secret achievement', 'secret achievements')} left to find.
        </p>
      )}
    </>
  )
}

/** Where the progress is, when there is no next level to show. */
function nothingNext(progress: AchievementProgress): string {
  // Not "nothing left": there may be secret levels the player doesn't know about.
  if (progress.secret) return 'Secret'
  return progress.resetsAfterPrestige ? 'Nothing left this run' : 'Nothing left to unlock'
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
        <span className="shrink-0">{next ? words : nothingNext(progress)}</span>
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
        <p className="text-[13px] text-fg-muted">{unlockedWords(progress.statistic, unlocked)}</p>
      )}
    </li>
  )
}
