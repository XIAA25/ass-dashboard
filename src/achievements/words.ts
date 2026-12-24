import type {
  AchievementProgress,
  AchievementRuleFields,
  AchievementScope,
  AchievementStatistic,
  Activity,
  LevelProgress,
  UnlockedAchievement,
  UnseenUnlock,
} from '../api/types'

export const STATISTIC_WORDS: Record<AchievementStatistic, string> = {
  CYCLES: 'Cycles',
  TOTAL_HOURS: 'Hours played',
  DIFFERENT_ACTIVITIES: 'Different activities played',
  FIRST_DINNER_VOTER: 'First votes in dinner polls',
  TIMES_PRESTIGED: 'Times prestiged',
  GIVEN_BY_ADMIN: 'Given by the admin',
}

/** Whether the admin says on which activities it counts. */
export function isScoped(statistic: AchievementStatistic): boolean {
  return statistic === 'CYCLES' || statistic === 'TOTAL_HOURS'
}

/** Whether the admin gives it to players by hand: it has one level, and no progress. */
export function isGiven(statistic: AchievementStatistic): boolean {
  return statistic === 'GIVEN_BY_ADMIN'
}

/** Whether it can start over after a prestige. */
export function isResettable(statistic: AchievementStatistic): boolean {
  return statistic !== 'TIMES_PRESTIGED' && !isGiven(statistic)
}

export const SCOPE_WORDS: Record<AchievementScope, string> = {
  ANY_ACTIVITY: 'any activity',
  ONE_ACTIVITY: 'one activity',
  ALL_ACTIVITIES: 'all activities together',
}

/** The achievement as the admin reads it: "1, 3, 10 cycles on any activity". */
export function ruleSentence(
  {
    statistic,
    scope,
    activityId,
    levels,
  }: Pick<AchievementRuleFields, 'statistic' | 'scope' | 'activityId' | 'levels'>,
  activities: Activity[],
): string {
  if (statistic === 'GIVEN_BY_ADMIN') return STATISTIC_WORDS[statistic]
  // While the activities load, or before one is chosen, the general words stand in for its name.
  const activity = activities.find((one) => one.id === activityId)?.name
  const where = scope === null || scope === 'ALL_ACTIVITIES' ? '' : ` on ${activity ?? SCOPE_WORDS[scope]}`
  const [only] = levels
  if (levels.length === 1 && only.threshold === 1) return `${levelWords(statistic, 1)}${where}`
  const thresholds = levels.map((level) => level.threshold.toLocaleString()).join(', ')
  return `${thresholds} ${PROGRESS_WORDS[statistic]}${where}`
}

const UNIT_WORDS: Record<Exclude<AchievementStatistic, 'GIVEN_BY_ADMIN'>, [one: string, many: string]> = {
  CYCLES: ['cycle', 'cycles'],
  TOTAL_HOURS: ['hour', 'hours'],
  DIFFERENT_ACTIVITIES: ['activity', 'activities'],
  FIRST_DINNER_VOTER: ['first vote', 'first votes'],
  TIMES_PRESTIGED: ['prestige', 'prestiges'],
}

/** What a player's line counts: "Cycles on maimai", or "Cycles on maimai, this run" when it resets. */
export function progressSubject({
  statistic,
  scope,
  activityName,
  resetsAfterPrestige,
}: Pick<UnlockedAchievement, 'statistic' | 'scope' | 'activityName' | 'resetsAfterPrestige'>): string {
  const where = scope === null ? '' : ` on ${activityName ?? SCOPE_WORDS[scope]}`
  return `${STATISTIC_WORDS[statistic]}${where}${resetsAfterPrestige ? ', this run' : ''}`
}

/** "1 achievement", "3 achievements" */
export function counted(count: number, one: string, many: string): string {
  return `${count.toLocaleString()} ${count === 1 ? one : many}`
}

const PROGRESS_WORDS: Record<Exclude<AchievementStatistic, 'GIVEN_BY_ADMIN'>, string> = {
  CYCLES: 'cycles',
  TOTAL_HOURS: 'hours played',
  DIFFERENT_ACTIVITIES: 'different activities',
  FIRST_DINNER_VOTER: 'first votes for dinner',
  TIMES_PRESTIGED: 'prestiges',
}

/** "2 of 3 cycles on maimai"; for one the admin gives, which has no progress, only how to get it. */
export function progressWords(
  { statistic, activityName, value }: AchievementProgress,
  threshold: number,
): string {
  if (statistic === 'GIVEN_BY_ADMIN') return STATISTIC_WORDS[statistic]
  // Only what narrows it down: all activities together is every cycle there is.
  const where = activityName === null ? '' : ` on ${activityName}`
  return `${value.toLocaleString()} of ${threshold.toLocaleString()} ${PROGRESS_WORDS[statistic]}${where}`
}

/** What a level asks: "3 cycles"; null for one the admin gives. */
export function levelWords(statistic: AchievementStatistic, threshold: number): string | null {
  return statistic === 'GIVEN_BY_ADMIN' ? null : counted(threshold, ...UNIT_WORDS[statistic])
}

/** "Unlocked: 1 / 3", or only "Unlocked" when there is no number to reach. */
export function unlockedWords(statistic: AchievementStatistic, unlocked: LevelProgress[]): string {
  if (isGiven(statistic)) return 'Unlocked'
  return `Unlocked: ${unlocked.map((level) => level.threshold.toLocaleString()).join(' / ')}`
}

/** What the player did for it: "3 cycles on maimai", or "Given by the admin". */
export function reachedWords({ statistic, scope, activityName, threshold }: UnseenUnlock): string {
  if (statistic === 'GIVEN_BY_ADMIN') return STATISTIC_WORDS[statistic]
  const where = scope === null ? '' : ` on ${activityName ?? SCOPE_WORDS[scope]}`
  return `${counted(threshold, ...UNIT_WORDS[statistic])}${where}`
}
