import { useQuery } from '@tanstack/react-query'
import { apiJson } from './client'
import type { AchievementRule, AchievementRuleFields } from './types'

export const achievementKeys = {
  rules: ['achievements', 'rules'] as const,
}

/** Every achievement the admin wrote, on or off, sorted by name. Admin only. */
export function useAchievementRules() {
  return useQuery<AchievementRule[]>({
    queryKey: achievementKeys.rules,
    queryFn: () => apiJson<AchievementRule[]>('/admin/achievements'),
  })
}

/** A new achievement starts on. */
export function createAchievementRule(fields: AchievementRuleFields): Promise<AchievementRule> {
  return apiJson<AchievementRule>('/admin/achievements', { method: 'POST', json: fields })
}

/** Replaces every field, the levels and on/off included. */
export function updateAchievementRule({ id, ...fields }: AchievementRule): Promise<AchievementRule> {
  return apiJson<AchievementRule>(`/admin/achievements/${id}`, { method: 'PUT', json: fields })
}
