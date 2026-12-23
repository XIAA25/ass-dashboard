import { useState } from 'react'
import { counted, progressSubject } from '../achievements/words'
import { useLeaderboard, usePlayerProfile } from '../api/achievements'
import { toUserMessage } from '../api/errors'
import type { LeaderboardEntry, UnlockedAchievement } from '../api/types'
import { Avatar, Card, ErrorMessage, Sheet, Spinner } from '../components/ui'

/** Everyone's permanent achievements and prestiges (DESIGN.md, Achievements); a row opens what that player has. */
export function Leaderboard({ myId }: { myId: number | undefined }) {
  const leaderboard = useLeaderboard()
  const [opened, setOpened] = useState<LeaderboardEntry | null>(null)

  if (leaderboard.isPending) return <Spinner />
  if (leaderboard.isError) return <ErrorMessage>{toUserMessage(leaderboard.error)}</ErrorMessage>
  if (leaderboard.data.length === 0) {
    return (
      <Card>
        <p className="text-[15px] text-fg-subtle">Nobody has a permanent achievement or a prestige yet.</p>
      </Card>
    )
  }
  return (
    <>
      <Card>
        <ol aria-label="Leaderboard" className="-my-2 flex flex-col divide-y divide-border">
          {leaderboard.data.map((entry) => (
            <li key={entry.userId} className="py-1">
              <button
                type="button"
                onClick={() => setOpened(entry)}
                className="flex min-h-14 w-full items-center gap-3 rounded-xl px-2 text-left transition-colors hover:bg-surface-2"
              >
                <span className="w-8 shrink-0 text-right text-[15px] font-semibold text-fg-muted tabular-nums">
                  {entry.rank}
                </span>
                <Avatar name={entry.username} me={entry.userId === myId} />
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate text-[15px] font-semibold text-fg">
                    {entry.username}
                    {entry.userId === myId && ' (you)'}
                  </span>
                  <span className="text-[13px] text-fg-subtle">{numbers(entry)}</span>
                </span>
              </button>
            </li>
          ))}
        </ol>
      </Card>
      {opened && <PlayerSheet entry={opened} onClose={() => setOpened(null)} />}
    </>
  )
}

/** "14 permanent · 2 prestiges" */
function numbers({
  permanentAchievements,
  timesPrestiged,
}: Pick<LeaderboardEntry, 'permanentAchievements' | 'timesPrestiged'>): string {
  return `${permanentAchievements.toLocaleString()} permanent · ${counted(timesPrestiged, 'prestige', 'prestiges')}`
}

function PlayerSheet({ entry, onClose }: { entry: LeaderboardEntry; onClose: () => void }) {
  const profile = usePlayerProfile(entry.userId)
  return (
    <Sheet title={entry.username} subtitle={numbers(profile.data ?? entry)} onClose={onClose}>
      {profile.data ? (
        profile.data.achievements.length + profile.data.hiddenSecrets === 0 ? (
          <p className="pb-4 text-[15px] text-fg-subtle">Nothing unlocked at the moment.</p>
        ) : (
          <ul aria-label="Unlocked achievements" className="flex flex-col divide-y divide-border pb-4">
            {profile.data.achievements.map((achievement) => (
              <UnlockedRow
                key={`${achievement.ruleId}-${achievement.activityId}`}
                achievement={achievement}
              />
            ))}
            {Array.from({ length: profile.data.hiddenSecrets }, (_, index) => (
              <li key={`secret-${index}`} className="py-3 text-[15px] font-semibold text-fg-subtle">
                Secret achievement
              </li>
            ))}
          </ul>
        )
      ) : profile.isError ? (
        <ErrorMessage>{toUserMessage(profile.error)}</ErrorMessage>
      ) : (
        <Spinner />
      )}
    </Sheet>
  )
}

function UnlockedRow({ achievement }: { achievement: UnlockedAchievement }) {
  return (
    <li className="flex flex-col gap-1 py-3">
      <div className="flex items-baseline justify-between gap-3">
        <span className="min-w-0 text-[15px] font-semibold text-fg">{achievement.name}</span>
        {achievement.secret && <span className="shrink-0 text-[13px] text-fg-subtle">Secret</span>}
      </div>
      <span className="text-[13px] text-fg-subtle">{progressSubject(achievement)}</span>
      <span className="text-[13px] text-fg-muted">
        Unlocked: {achievement.levels.map((level) => level.threshold.toLocaleString()).join(' / ')}
      </span>
    </li>
  )
}
