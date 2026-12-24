import { useState } from 'react'
import { useSearchParams } from 'react-router'
import { nextLevel, sortAchievements, SORT_WORDS, type AchievementSort } from '../achievements/sorting'
import { counted, isGiven, levelWords, progressSubject, progressWords } from '../achievements/words'
import { useMyAchievements } from '../api/achievements'
import { useMe } from '../api/auth'
import { useBranding } from '../api/branding'
import { toUserMessage } from '../api/errors'
import type { AchievementProgress, PlayerAchievements } from '../api/types'
import { MetaGameOff } from '../components/MetaGameOff'
import {
  ErrorMessage,
  Page,
  Popup,
  ProgressRing,
  Section,
  SortMenu,
  Spinner,
  TitleTabs,
} from '../components/ui'
import { formatCoins } from '../lib/coins'
import { DEFAULT_BRANDING } from '../theme/branding'
import { Leaderboard } from './Leaderboard'
import { Prestige } from './Prestige'

const SORTS = (Object.keys(SORT_WORDS) as AchievementSort[]).map((value) => ({
  value,
  label: SORT_WORDS[value],
}))

/** The achievements (DESIGN.md): the player's own with their progress, or everyone's leaderboard. */
export function AchievementsPage() {
  const me = useMe().data
  const optedIn = me?.metaGameOptIn ?? false
  const mine = useMyAchievements(optedIn)
  const { currencyName } = useBranding().data ?? DEFAULT_BRANDING
  const [searchParams] = useSearchParams()
  const onLeaderboard = searchParams.get('tab') === 'leaderboard'

  if (!optedIn) {
    return (
      <Page title="Achievements" width="list">
        <MetaGameOff what="are no achievements" />
      </Page>
    )
  }
  return (
    <Page
      width="list"
      title={
        <TitleTabs
          label="Achievements"
          tabs={[
            { to: '/achievements', label: 'Mine', current: !onLeaderboard },
            { to: '/achievements?tab=leaderboard', label: 'Leaderboard', current: onLeaderboard },
          ]}
        />
      }
      detail={mine.data && `${formatCoins(mine.data.balance)} ${currencyName}`}
    >
      {onLeaderboard ? (
        <Leaderboard by={searchParams.get('by')} myId={me?.id} />
      ) : mine.data ? (
        <MyAchievements mine={mine.data} currencyName={currencyName} />
      ) : mine.isError ? (
        <ErrorMessage>{toUserMessage(mine.error)}</ErrorMessage>
      ) : (
        <Spinner />
      )}
    </Page>
  )
}

function MyAchievements({ mine, currencyName }: { mine: PlayerAchievements; currencyName: string }) {
  const { achievements, prestige, secretsLeft } = mine
  const thisRun = achievements.filter((progress) => progress.resetsAfterPrestige)
  const permanent = achievements.filter((progress) => !progress.resetsAfterPrestige)
  return (
    <>
      {(prestige.timesPrestiged > 0 || thisRun.length > 0) && (
        <Prestige progress={prestige} currencyName={currencyName} />
      )}
      {thisRun.length > 0 && (
        <AchievementSection title="This run" achievements={thisRun} currencyName={currencyName} />
      )}
      {permanent.length > 0 && (
        <AchievementSection title="Permanent" achievements={permanent} currencyName={currencyName} />
      )}
      {achievements.length === 0 && (
        <p className="text-[15px] text-fg-subtle">
          {secretsLeft === 0 ? 'There are no achievements yet.' : 'You have no achievements to show yet.'}
        </p>
      )}
      {secretsLeft > 0 && (
        <p className="text-[13px] text-fg-subtle">
          {counted(secretsLeft, 'secret achievement', 'secret achievements')} left to find.
        </p>
      )}
    </>
  )
}

/** Achievements that belong together, sorted on their own. */
function AchievementSection({
  title,
  achievements,
  currencyName,
}: {
  title: string
  achievements: AchievementProgress[]
  currencyName: string
}) {
  const [sort, setSort] = useState<AchievementSort>('closest')
  // Which one is open, not the object: its numbers may be refreshed meanwhile.
  const [openKey, setOpenKey] = useState<string | null>(null)
  const open = achievements.find((progress) => keyOf(progress) === openKey)
  return (
    <Section title={title} control={<SortMenu options={SORTS} value={sort} onChange={setSort} />}>
      <ul aria-label={title}>
        {sortAchievements(achievements, sort).map((progress) => (
          <li key={keyOf(progress)}>
            <AchievementRow
              progress={progress}
              currencyName={currencyName}
              onOpen={() => setOpenKey(keyOf(progress))}
            />
          </li>
        ))}
      </ul>
      {open && <LevelsPopup progress={open} currencyName={currencyName} onClose={() => setOpenKey(null)} />}
    </Section>
  )
}

/** One on "any activity" is there once per activity. */
function keyOf({ ruleId, activityId }: AchievementProgress): string {
  return `${ruleId}-${activityId}`
}

/** Where it is, when there is no next level to show. */
function nothingNext({ secret, statistic, resetsAfterPrestige }: AchievementProgress): string {
  // Not that nothing is left: there may be secret levels the player doesn't know about.
  if (secret) return 'Secret'
  if (isGiven(statistic)) return 'Unlocked'
  return resetsAfterPrestige ? 'Done for this run' : 'All unlocked'
}

function AchievementRow({
  progress,
  currencyName,
  onOpen,
}: {
  progress: AchievementProgress
  currencyName: string
  onOpen: () => void
}) {
  const next = nextLevel(progress)
  const fraction = !next ? 1 : isGiven(progress.statistic) ? 0 : progress.value / next.threshold
  return (
    <button
      type="button"
      onClick={onOpen}
      className="-mx-2 flex min-h-[60px] w-[calc(100%+16px)] items-center gap-4 rounded-lg px-2 py-1.5 text-left transition-colors hover:bg-surface-2"
    >
      <ProgressRing fraction={fraction} />
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="text-[15px] font-medium wrap-break-word">{progress.name}</span>
        <span className="text-[13px] text-fg-subtle">
          {next ? progressWords(progress, next.threshold) : nothingNext(progress)}
        </span>
      </span>
      {next && (
        <span className="shrink-0 text-sm text-fg-subtle">
          +{next.reward.toLocaleString()} {currencyName}
        </span>
      )}
    </button>
  )
}

/** What each level asks and pays, and which the player has. */
function LevelsPopup({
  progress,
  currencyName,
  onClose,
}: {
  progress: AchievementProgress
  currencyName: string
  onClose: () => void
}) {
  return (
    <Popup title={progress.name} detail={progressSubject(progress)} onClose={onClose}>
      <ul aria-label="Levels" className="mt-4">
        {progress.levels.map((level) => (
          <li key={level.threshold} className="flex min-h-[52px] items-center gap-4">
            <ProgressRing fraction={level.unlockedAt ? 1 : 0} />
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="text-[15px]">
                {levelWords(progress.statistic, level.threshold) ?? 'Given by the admin'}
              </span>
              {level.unlockedAt && (
                <span className="text-[13px] text-fg-subtle">
                  Unlocked {new Date(level.unlockedAt).toLocaleDateString(undefined, { dateStyle: 'long' })}
                </span>
              )}
            </span>
            <span className="shrink-0 text-sm text-fg-subtle">
              +{level.reward.toLocaleString()} {currencyName}
            </span>
          </li>
        ))}
      </ul>
      {progress.secret && <p className="mt-3 text-[13px] text-fg-subtle">Secret</p>}
    </Popup>
  )
}
