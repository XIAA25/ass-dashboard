import type {
  AchievementRuleFields,
  AchievementScope,
  AchievementStatistic,
  Activity,
  UnlockedAchievement,
} from '../api/types'

export const STATISTIC_WORDS: Record<AchievementStatistic, string> = {
  CYCLES: 'Cycles',
  TOTAL_HOURS: 'Hours played',
  DIFFERENT_ACTIVITIES: 'Different activities played',
  TIMES_PRESTIGED: 'Times prestiged',
}

/** Whether the admin says on which activities it counts. */
export function isScoped(statistic: AchievementStatistic): boolean {
  return statistic === 'CYCLES' || statistic === 'TOTAL_HOURS'
}

/** Whether it can start over after a prestige. */
export function isResettable(statistic: AchievementStatistic): boolean {
  return statistic !== 'TIMES_PRESTIGED'
}

export const SCOPE_WORDS: Record<AchievementScope, string> = {
  ANY_ACTIVITY: 'any activity',
  ONE_ACTIVITY: 'one activity',
  ALL_ACTIVITIES: 'all activities together',
}

/** The achievement as the admin reads it: "Cycles on any activity reach 1 / 3 / 10". */
export function ruleSentence(
  {
    statistic,
    scope,
    activityId,
    levels,
  }: Pick<AchievementRuleFields, 'statistic' | 'scope' | 'activityId' | 'levels'>,
  activities: Activity[],
): string {
  // While the activities load, or before one is chosen, the general words stand in for its name.
  const activity = activities.find((one) => one.id === activityId)?.name
  const where = scope === null ? '' : ` on ${activity ?? SCOPE_WORDS[scope]}`
  return `${STATISTIC_WORDS[statistic]}${where} reach ${levels.map((level) => level.threshold).join(' / ')}`
}

const UNIT_WORDS: Record<AchievementStatistic, string> = {
  CYCLES: 'cycles',
  TOTAL_HOURS: 'hours',
  DIFFERENT_ACTIVITIES: 'activities',
  TIMES_PRESTIGED: 'prestiges',
}

/** What a player's line counts: "Cycles on maimai", or "Cycles on maimai · this run" when it resets. */
export function progressSubject({
  statistic,
  scope,
  activityName,
  resetsAfterPrestige,
}: Pick<UnlockedAchievement, 'statistic' | 'scope' | 'activityName' | 'resetsAfterPrestige'>): string {
  const where = scope === null ? '' : ` on ${activityName ?? SCOPE_WORDS[scope]}`
  return `${STATISTIC_WORDS[statistic]}${where}${resetsAfterPrestige ? ' · this run' : ''}`
}

/** "1 achievement", "3 achievements" */
export function counted(count: number, one: string, many: string): string {
  return `${count.toLocaleString()} ${count === 1 ? one : many}`
}

/** "2 of 3 cycles" */
export function progressWords(value: number, threshold: number, statistic: AchievementStatistic): string {
  return `${value} of ${threshold} ${UNIT_WORDS[statistic]}`
}
