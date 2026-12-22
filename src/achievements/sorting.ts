import type { AchievementProgress, LevelProgress } from '../api/types'

export type AchievementSort = 'closest' | 'recent' | 'reward' | 'name'

export const SORT_WORDS: Record<AchievementSort, string> = {
  closest: 'Closest to unlocking',
  recent: 'Recently unlocked',
  reward: 'Biggest next reward',
  name: 'Name',
}

/** The level to unlock next; undefined when nothing is left. */
export function nextLevel(progress: AchievementProgress): LevelProgress | undefined {
  return progress.levels.find((level) => level.unlockedAt === null)
}

// What each order looks at, highest first. An achievement it says nothing about (none left, none unlocked) goes last.
const RANKS: Record<AchievementSort, (progress: AchievementProgress) => number> = {
  closest: (progress) => {
    const next = nextLevel(progress)
    return next ? progress.value / next.threshold : -1
  },
  recent: (progress) =>
    Math.max(-1, ...progress.levels.map((level) => (level.unlockedAt ? Date.parse(level.unlockedAt) : -1))),
  reward: (progress) => nextLevel(progress)?.reward ?? -1,
  name: () => 0,
}

/** A sorted copy; equal ones by name, then by activity. */
export function sortAchievements(
  achievements: AchievementProgress[],
  sort: AchievementSort,
): AchievementProgress[] {
  const rank = RANKS[sort]
  return [...achievements].sort(
    (a, b) =>
      rank(b) - rank(a) ||
      a.name.localeCompare(b.name) ||
      (a.activityName ?? '').localeCompare(b.activityName ?? ''),
  )
}
