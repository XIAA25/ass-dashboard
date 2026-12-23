import { useQuery } from '@tanstack/react-query'
import { apiJson, apiVoid } from './client'
import type {
  AchievementPreview,
  AchievementRule,
  AchievementRuleFields,
  AchievementSettings,
  LeaderboardEntry,
  PlayerAchievements,
  PlayerProfile,
  UnseenUnlock,
  User,
} from './types'

export const achievementKeys = {
  rules: ['achievements', 'rules'] as const,
  candidates: (ruleId: number) => ['achievements', 'candidates', ruleId] as const,
  mine: ['achievements', 'mine'] as const,
  unseen: ['achievements', 'unseen'] as const,
  leaderboard: (kind: LeaderboardKind) => ['achievements', 'leaderboard', kind] as const,
  player: (userId: number) => ['achievements', 'player', userId] as const,
  settings: ['settings', 'achievements'] as const,
}

/** The logged-in player's balance and progress. Refused (409) without the meta-game, so not asked for then. */
export function useMyAchievements(metaGameOptIn: boolean) {
  return useQuery<PlayerAchievements>({
    queryKey: achievementKeys.mine,
    queryFn: () => apiJson<PlayerAchievements>('/achievements'),
    enabled: metaGameOptIn,
    // Always fresh on opening the page: a cycle may just have ended.
    staleTime: 0,
  })
}

/** What the logged-in player unlocked and has not closed the notice of, newest first. */
export function useUnseenUnlocks(metaGameOptIn: boolean) {
  return useQuery<UnseenUnlock[]>({
    queryKey: achievementKeys.unseen,
    queryFn: () => apiJson<UnseenUnlock[]>('/achievements/unseen'),
    enabled: metaGameOptIn,
    refetchInterval: 5000,
    staleTime: 0,
  })
}

/** Closes the notice on all the player's devices. One unlocked after `lastUnlockId` is still announced. */
export function markUnlocksSeen(lastUnlockId: number): Promise<void> {
  return apiVoid('/achievements/seen', { method: 'POST', json: { lastUnlockId } })
}

export type LeaderboardKind = 'achievements' | 'prestiges' | 'items'

const LEADERBOARD_PATHS: Record<LeaderboardKind, string> = {
  achievements: '/achievements/leaderboard',
  prestiges: '/achievements/prestige-leaderboard',
  items: '/gacha/leaderboard',
}

export function useLeaderboard(kind: LeaderboardKind) {
  return useQuery<LeaderboardEntry[]>({
    queryKey: achievementKeys.leaderboard(kind),
    queryFn: () => apiJson<LeaderboardEntry[]>(LEADERBOARD_PATHS[kind]),
    staleTime: 0,
  })
}

/** What a player on the leaderboard has, as the logged-in player may see it. */
export function usePlayerProfile(userId: number) {
  return useQuery<PlayerProfile>({
    queryKey: achievementKeys.player(userId),
    queryFn: () => apiJson<PlayerProfile>(`/achievements/players/${userId}`),
    staleTime: 0,
  })
}

/** Pays the reward and starts a new run; answers with the player's page as it is then. */
export function prestige(): Promise<PlayerAchievements> {
  return apiJson<PlayerAchievements>('/achievements/prestige', { method: 'POST' })
}

/** Admin only. */
export function useAchievementSettings() {
  return useQuery<AchievementSettings>({
    queryKey: achievementKeys.settings,
    queryFn: () => apiJson<AchievementSettings>('/admin/settings/achievements'),
    // Always fresh on opening the page: what a run offers changes with every achievement and activity.
    staleTime: 0,
  })
}

export function updateAchievementSettings(
  settings: Omit<AchievementSettings, 'offeredPerRun'>,
): Promise<AchievementSettings> {
  return apiJson<AchievementSettings>('/admin/settings/achievements', { method: 'PUT', json: settings })
}

/** Every achievement the admin wrote, on or off, sorted by name. Admin only. */
export function useAchievementRules() {
  return useQuery<AchievementRule[]>({
    queryKey: achievementKeys.rules,
    queryFn: () => apiJson<AchievementRule[]>('/admin/achievements'),
  })
}

/**
 * What saving these fields would unlock and pay. Asked as if the achievement is on: one that is off unlocks this when it
 * is switched on.
 *
 * @param ruleId null for a new achievement
 * @param fields null while the form is not complete
 */
export function useAchievementPreview(ruleId: number | null, fields: AchievementRuleFields | null) {
  return useQuery<AchievementPreview>({
    queryKey: ['achievements', 'preview', ruleId, fields],
    queryFn: () =>
      ruleId === null
        ? apiJson<AchievementPreview>('/admin/achievements/preview', { method: 'POST', json: fields })
        : apiJson<AchievementPreview>(`/admin/achievements/${ruleId}/preview`, {
            method: 'POST',
            json: { ...fields, enabled: true },
          }),
    enabled: fields !== null,
    // Never an old answer: players keep playing while the admin types.
    staleTime: 0,
    gcTime: 0,
  })
}

/** Who can still be given this achievement by hand, sorted by username. Admin only. */
export function useAchievementCandidates(ruleId: number) {
  return useQuery<User[]>({
    queryKey: achievementKeys.candidates(ruleId),
    queryFn: () => apiJson<User[]>(`/admin/achievements/${ruleId}/candidates`),
    staleTime: 0,
    // Not even for a moment the old list: the player who just got it would still be on it.
    gcTime: 0,
  })
}

/** Pays the player at once; it can't be undone. */
export function giveAchievement(ruleId: number, userId: number): Promise<void> {
  return apiVoid(`/admin/achievements/${ruleId}/give`, { method: 'POST', json: { userId } })
}

/** A new achievement starts on. */
export function createAchievementRule(fields: AchievementRuleFields): Promise<AchievementRule> {
  return apiJson<AchievementRule>('/admin/achievements', { method: 'POST', json: fields })
}

/** Replaces every field, the levels and on/off included. */
export function updateAchievementRule(
  id: number,
  fields: AchievementRuleFields & { enabled: boolean },
): Promise<AchievementRule> {
  return apiJson<AchievementRule>(`/admin/achievements/${id}`, { method: 'PUT', json: fields })
}
