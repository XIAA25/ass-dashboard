// With its extension, so Node can run the tests of this file without a build.
import { ALWAYS } from './chances.ts'

/** What decides how long a rarity takes to complete. Chances in hundredths of a percent, null while not readable. */
export interface RarityOdds {
  pullChance: number | null
  maxCreationChance: number | null
  items: number
}

export interface IdealNumbers {
  /** The rarity the others are compared with, and how long that one takes. Null when no rarity has an item. */
  basis: { index: number; items: number; pulls: number } | null
  /** Per rarity, in the same order. Null when its items can't be pulled, or without a basis. */
  items: (number | null)[]
}

/**
 * The chance that one pull gives an item of this rarity, from 0 to 1. The rest of its pulls are creations: counted at their
 * maximum, as if players have found every item.
 */
function itemChance({ pullChance, maxCreationChance }: RarityOdds): number {
  return ((pullChance ?? 0) / ALWAYS) * (1 - (maxCreationChance ?? 0) / ALWAYS)
}

/** The rarity with the lowest chance that its items can still be pulled with; the last one when several are equal. */
export function rarestIndex(rarities: RarityOdds[], onlyWithItems = false): number | null {
  let rarest: number | null = null
  rarities.forEach((rarity, index) => {
    const chance = itemChance(rarity)
    if (chance === 0 || (onlyWithItems && rarity.items === 0)) return
    if (rarest === null || chance <= itemChance(rarities[rarest])) rarest = index
  })
  return rarest
}

/**
 * How many items each rarity needs to take as long to complete as the rarest one that has an item, or as the rarest one
 * of all with a planned number of items.
 */
export function idealNumbers(rarities: RarityOdds[], planned: number | null): IdealNumbers {
  const index = rarestIndex(rarities, planned === null)
  if (index === null) return { basis: null, items: rarities.map(() => null) }
  const items = planned ?? rarities[index].items
  const pulls = pullsToComplete(items, itemChance(rarities[index]))
  return {
    basis: { index, items, pulls },
    items: rarities.map((rarity) => {
      const chance = itemChance(rarity)
      return chance === 0 ? null : closestNumber(pulls, chance)
    }),
  }
}

/**
 * The average number of pulls to get all items of one rarity. With k of the n still missing, a pull gives a new one with
 * chance × k/n, so that takes n / (chance × k) pulls; added up for every k from n to 1. The last ones take the longest:
 * by then most pulls are duplicates.
 */
function pullsToComplete(items: number, chance: number): number {
  let sum = 0
  for (let missing = 1; missing <= items; missing++) sum += 1 / missing
  return (items * sum) / chance
}

/** The number of items, at least 1, that takes closest to this many pulls. */
function closestNumber(pulls: number, chance: number): number {
  let items = 1
  let sum = 1
  let before = 0
  while ((items * sum) / chance < pulls) {
    before = (items * sum) / chance
    items++
    sum += 1 / items
  }
  const after = (items * sum) / chance
  return items > 1 && pulls - before <= after - pulls ? items - 1 : items
}

/** How finely `pullsToGetAll` adds up: far more than the three digits that are shown. */
const STEPS = 2000

/**
 * The average number of pulls to get every item of every rarity, with this many items in each. Rarities fill up side by
 * side, so this is neither their sum nor the longest of them.
 *
 * An average wait is the chance to be still waiting, added up over time. After t pulls, one item is found with chance
 * 1 - e^(-chance × t / items), and all are found with the product of those. The steps grow with t, because
 * the rarest items need thousands of times more pulls than the most common ones.
 *
 * Null when there is nothing to get.
 */
export function pullsToGetAll(rarities: RarityOdds[], items: (number | null)[]): number | null {
  const sets = rarities
    .map((rarity, index) => ({ chance: itemChance(rarity), items: items[index] ?? 0 }))
    .filter((set) => set.chance > 0 && set.items > 0)
  if (sets.length === 0) return null

  const stillWaiting = (pulls: number) => {
    // Logarithms, because a product of hundreds of tiny chances is too small for a number.
    const allFound = sets.reduce(
      (sum, set) => sum + set.items * Math.log(-Math.expm1((-set.chance * pulls) / set.items)),
      0,
    )
    return -Math.expm1(allFound)
  }
  // Before the start, everybody is still waiting; after the end, nobody is.
  const start = 0.001
  const end = Math.max(...sets.map((set) => (set.items / set.chance) * (Math.log(set.items) + 40)))
  const step = Math.log(end / start) / STEPS
  let average = start
  for (let index = 0; index < STEPS; index++) {
    const from = start * Math.exp(index * step)
    const to = start * Math.exp((index + 1) * step)
    average += ((stillWaiting(from) * from + stillWaiting(to) * to) / 2) * step
  }
  return average
}

/** Three digits: an average says no more than that. */
export function aboutPulls(pulls: number): string {
  return `about ${Number(Math.max(1, Math.round(pulls)).toPrecision(3)).toLocaleString()}`
}
