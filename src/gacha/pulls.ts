import type { PlayerGacha, Pull, PulledItem, RarityProgress } from '../api/types'

export const PULLS_MAX = 1000

/** How long each stage of the build-up plays, in milliseconds. */
export const STAGE_MS = [600, 700, 1000, 1300, 1800]

// Below each of these pull chances (hundredths of a percent), the build-up plays one stage more.
const STAGE_CHANCES = [2000, 500, 100, 20]

/** How many stages play before a pull of this rarity is shown: 1 for a common one, 5 for the rarest. */
export function stagesOf(pullChance: number): number {
  return 1 + STAGE_CHANCES.filter((chance) => pullChance < chance).length
}

type Funds = Pick<PlayerGacha, 'balance' | 'freePulls' | 'pullPrice'>

export function affordablePulls({ balance, freePulls, pullPrice }: Funds): number {
  return Math.min(PULLS_MAX, freePulls + Math.floor(balance / pullPrice))
}

/** What this many pulls cost: the free ones go first. */
export function costOf(pulls: number, { freePulls, pullPrice }: Funds): number {
  return Math.max(0, pulls - freePulls) * pullPrice
}

export interface RarityRecap {
  rarity: RarityProgress
  newItems: PulledItem[]
  creations: number
  duplicates: number
  /** What those duplicates were sold for, together. */
  coins: number
}

/** What some pulls gave, per rarity they hit, the rarest first. */
export function recapOf(pulls: Pull[], rarities: RarityProgress[]): RarityRecap[] {
  return rarities
    .map((rarity) => {
      const hits = pulls.filter((pull) => pull.rarityId === rarity.id)
      return {
        rarity,
        newItems: hits.flatMap((pull) => (pull.kind === 'NEW_ITEM' && pull.item ? [pull.item] : [])),
        creations: hits.filter((pull) => pull.kind === 'CREATION').length,
        duplicates: hits.filter((pull) => pull.kind === 'DUPLICATE').length,
        coins: hits.reduce((sum, pull) => sum + pull.coins, 0),
      }
    })
    .filter((recap) => recap.newItems.length + recap.creations + recap.duplicates > 0)
    .reverse()
}
