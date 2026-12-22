import type { AchievementRuleFields, AchievementScope, AchievementStatistic, Activity } from '../api/types'

export const STATISTIC_WORDS: Record<AchievementStatistic, string> = {
  CYCLES: 'Cycles',
  TOTAL_HOURS: 'Hours played',
  DIFFERENT_ACTIVITIES: 'Different activities played',
}

export const SCOPE_WORDS: Record<AchievementScope, string> = {
  ANY_ACTIVITY: 'any activity',
  ONE_ACTIVITY: 'one activity',
  ALL_ACTIVITIES: 'all activities together',
}

/** The achievement as the admin reads it: "Cycles on any activity reach 1 / 3 / 10". */
export function ruleSentence(
  { statistic, scope, activityId, levels }: Omit<AchievementRuleFields, 'name'>,
  activities: Activity[],
): string {
  // While the activities load, or before one is chosen, the general words stand in for its name.
  const activity = activities.find((one) => one.id === activityId)?.name
  const where = scope === null ? '' : ` on ${activity ?? SCOPE_WORDS[scope]}`
  return `${STATISTIC_WORDS[statistic]}${where} reach ${levels.map((level) => level.threshold).join(' / ')}`
}
