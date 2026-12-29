import type { components } from './schema'

type Schemas = components['schemas']

/**
 * Makes every property of a generated DTO required.
 *
 * The generated types mark every field optional, because the backend's Java records produce no OpenAPI
 * `required` list, not because the fields can be missing. Only apply it to DTOs whose fields the backend always
 * fills; a field that really can be null keeps `| null` explicitly.
 */
type AllRequired<T> = { [K in keyof T]-?: NonNullable<T[K]> }

/** `bannedAt` is null for everyone who is not banned. */
export type User = AllRequired<Omit<Schemas['UserDto'], 'bannedAt'>> & { bannedAt: string | null }

export type BannedUser = User & { bannedAt: string }

/** A new reset code: shown to the admin once. */
export type PasswordResetCode = AllRequired<Schemas['PasswordResetCodeDto']>

/** `discordUserId` is null when the user gets no messages; `available` is false in an arcade without a bot. */
export type DiscordSettings = AllRequired<Omit<Schemas['DiscordSettingsDto'], 'discordUserId'>> & {
  discordUserId: string | null
}

/** `logoUrl` is null when the arcade has no logo, `playerAddress` when the admin didn't set one. */
export type Branding = AllRequired<Omit<Schemas['BrandingDto'], 'logoUrl' | 'playerAddress'>> & {
  logoUrl: string | null
  playerAddress: string | null
}

export function isAdmin(user: User): boolean {
  return user.role === 'ADMIN'
}

export function isBanned(user: User): user is BannedUser {
  return user.bannedAt !== null
}

/** A player in a queue. `playStartedAt` is set while playing, `offerExpiresAt` while holding a turn offer. */
export type QueuePlayer = AllRequired<Omit<Schemas['QueuePlayerDto'], 'offerExpiresAt' | 'playStartedAt'>> & {
  offerExpiresAt: string | null
  playStartedAt: string | null
}

/** The queue's admin settings (times in seconds). The board carries them too. */
export type QueueSettings = AllRequired<Schemas['QueueSettingsDto']>

/** An activity as the admin manages it, on or off. `coinsPerCycle` is null when it pays the default. */
export type Activity = AllRequired<Omit<Schemas['AdminActivityDto'], 'coinsPerCycle'>> & {
  coinsPerCycle: number | null
}

/** What the admin fills in for a new activity. */
export type ActivityFields = Omit<Activity, 'id' | 'enabled'>

export type ArcadeSession = AllRequired<Omit<Schemas['ArcadeSessionDto'], 'endedAt'>> & {
  endedAt: string | null
}

/** One activity on the board: `playing.length` of `capacity` seats are in use. */
export type BoardActivity = AllRequired<
  Omit<Schemas['BoardActivityDto'], 'playing' | 'offered' | 'waiting'>
> & {
  playing: QueuePlayer[]
  offered: QueuePlayer[]
  waiting: QueuePlayer[]
}

/**
 * Everything the main screen shows, read by the backend at one moment. `now` is the server's time: timers are
 * computed from it, never from the device's clock alone. While paused, timers stand still at `pausedSince`. No
 * session running means the queues are closed.
 */
export type Board = {
  now: string
  pausedSince: string | null
  session: ArcadeSession | null
  activities: BoardActivity[]
  /** The accept times draw the "your turn" ring; the maximum catch-up words the order explanation. */
  queueSettings: QueueSettings
}

/** A tier of the gacha. Chances are in hundredths of a percent: 3800 is 38%. */
export type Rarity = AllRequired<Schemas['RarityDto']>
export type RarityEffect = Rarity['effect']

/** What the admin saves for one rarity. Without an id it is a new one. */
export type RarityFields = Omit<Rarity, 'id' | 'items' | 'waitingCreations'> & { id: number | null }

/** `averageDuplicateReturn`: what a pull that is always a duplicate pays back, without a prestige bonus. */
export type GachaSettings = AllRequired<Schemas['GachaSettingsDto']>

/** A rarity as the logged-in player sees it: how many items it has, and how many of those they have. */
export type RarityProgress = AllRequired<Schemas['RarityProgressDto']>

/** `bonusPercent`: how much more duplicates pay them, by their prestiges; `nextBonusPercent`: the same after one more. The rarities come from the most common to the rarest. */
export type PlayerGacha = AllRequired<Omit<Schemas['PlayerGachaDto'], 'rarities'>> & {
  rarities: RarityProgress[]
}

/** `author`: who created it from a creation; null for one the admin added. */
type WithAuthor<Item extends { author?: unknown }> = AllRequired<Omit<Item, 'author'>> & {
  author: string | null
}

export type PulledItem = WithAuthor<Schemas['PulledItemDto']>

export type ItemNameCheck = AllRequired<Schemas['ItemNameCheckDto']>

/** A picture from the web for an item's name. */
export type PictureSuggestion = AllRequired<Schemas['PictureSuggestionDto']>

/** What an admin gave the player. `rarityName` is null unless it is about creations. */
export type Gift = AllRequired<Omit<Schemas['GiftDto'], 'rarityName'>> & { rarityName: string | null }

/** What one pull gave. `item` is null for a creation; `coins` is what a duplicate was sold for, otherwise 0. */
export type Pull = AllRequired<Omit<Schemas['PullDto'], 'item'>> & { item: PulledItem | null }

export interface PullOutcome {
  pulls: Pull[]
  gacha: PlayerGacha
}

/** An item in the player's own collection. */
export type OwnedItem = WithAuthor<Schemas['OwnedItemDto']>

/** How many items of a rarity a player has. */
export type CollectionRarity = AllRequired<Schemas['CollectionRarityDto']>

/** Another player's items: `items` holds only those the logged-in player has too, the others are only counted. */
export interface PlayerCollection {
  userId: number
  username: string
  rarities: CollectionRarity[]
  items: OwnedItem[]
}

/** An item as the admin manages it. */
export type AdminItem = WithAuthor<Schemas['AdminItemDto']>

export type AchievementLevel = AllRequired<Schemas['AchievementLevelDto']>

export type AchievementStatistic = NonNullable<Schemas['AchievementRuleDto']['statistic']>

export type AchievementScope = NonNullable<Schemas['AchievementRuleDto']['scope']>

/**
 * What the admin writes: a statistic, where it counts, and the levels (lowest first). `scope` is null for a statistic
 * that is not about activities; `activityId` is only set for the scope `ONE_ACTIVITY`.
 */
export type AchievementRule = AllRequired<
  Omit<Schemas['AchievementRuleDto'], 'scope' | 'activityId' | 'levels' | 'unlockedThresholds'>
> & {
  scope: AchievementScope | null
  activityId: number | null
  levels: AchievementLevel[]
  /** The levels somebody has. They stay, and once there is one, what the achievement counts is fixed. */
  unlockedThresholds: number[]
}

/** What the admin fills in for a new achievement. */
export type AchievementRuleFields = Omit<AchievementRule, 'id' | 'enabled' | 'unlockedThresholds'>

/** What saving an achievement would unlock at once, for how many players, and what that pays in total. */
export type AchievementPreview = AllRequired<Schemas['AchievementPreviewDto']>

/** One level of a player's own progress; `unlockedAt` is null while they do not have it. */
export type LevelProgress = AllRequired<Omit<Schemas['AchievementLevelProgressDto'], 'unlockedAt'>> & {
  unlockedAt: string | null
}

/**
 * A player's own progress on an achievement, on one activity when it counts per activity (else `activityId` and
 * `activityName` are null). When nothing more can be unlocked, only the levels they have are there.
 */
export type AchievementProgress = AllRequired<
  Omit<Schemas['AchievementProgressDto'], 'scope' | 'activityId' | 'activityName' | 'levels'>
> & {
  scope: AchievementScope | null
  activityId: number | null
  activityName: string | null
  levels: LevelProgress[]
}

/** How far the player is towards a prestige: `unlocksThisRun` of `threshold` repeatable achievements. */
export type PrestigeProgress = AllRequired<Schemas['PrestigeProgressDto']>

export interface PlayerAchievements {
  balance: number
  prestige: PrestigeProgress
  /** How many secret achievements the player can still unlock. */
  secretsLeft: number
  achievements: AchievementProgress[]
}

/** Players with the same numbers share a rank. */
/** `score`: how many they have of what that leaderboard counts. */
export type LeaderboardEntry = AllRequired<Schemas['LeaderboardEntryDto']>

/** What another player has of an achievement: only the levels they unlocked, without their totals. */
export type UnlockedAchievement = AllRequired<
  Omit<Schemas['UnlockedAchievementDto'], 'scope' | 'activityId' | 'activityName' | 'levels'>
> & {
  scope: AchievementScope | null
  activityId: number | null
  activityName: string | null
  levels: LevelProgress[]
}

/** `hiddenSecrets`: how many secret achievements they have that the viewer doesn't. Nothing else is known of those. */
export type PlayerProfile = AllRequired<Omit<Schemas['PlayerProfileDto'], 'achievements'>> & {
  achievements: UnlockedAchievement[]
}

/** `offeredPerRun`: how many repeatable achievements a run has now. Below the threshold, nobody can prestige. */
export type AchievementSettings = AllRequired<Schemas['AchievementSettingsDto']>

/** A restaurant as the admin manages it, on or off. */
export type Restaurant = AllRequired<Omit<Schemas['RestaurantDto'], 'mapsUrl'>> & { mapsUrl: string | null }

/** What the admin fills in for a new restaurant. */
export type RestaurantFields = Pick<Restaurant, 'name' | 'mapsUrl'>

export type DinnerSettings = AllRequired<Schemas['DinnerSettingsDto']>

/** A restaurant in a poll, with the points it has so far. */
export type DinnerOption = AllRequired<Omit<Schemas['DinnerOptionDto'], 'mapsUrl'>> & {
  mapsUrl: string | null
}

/** Someone who answered. `choiceIds`: what they voted for, favourite first. */
export type DinnerParticipant = AllRequired<
  Omit<Schemas['DinnerParticipantDto'], 'orderRestaurantId' | 'orderText'>
> & { orderRestaurantId: number | null; orderText: string | null }

export type DinnerPoll = AllRequired<Omit<Schemas['DinnerPollDto'], 'options' | 'participants'>> & {
  options: DinnerOption[]
  participants: DinnerParticipant[]
}

/** `poll` is null when there is none, or when the admin hid it from players. */
export type Dinner = { now: string; poll: DinnerPoll | null }

/** An achievement the player got and has not closed the notice of. */
export type UnseenUnlock = AllRequired<Omit<Schemas['UnseenUnlockDto'], 'scope' | 'activityName'>> & {
  /** Null for a statistic that is not about activities. */
  scope: AchievementScope | null
  /** Null when it is not about one activity. */
  activityName: string | null
}
