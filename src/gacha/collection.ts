import type { OwnedItem, RarityProgress } from '../api/types'

export type CollectionSort = 'rarest' | 'commonest' | 'latest' | 'oldest' | 'name' | 'name-reversed'

export const COLLECTION_SORT_WORDS: Record<CollectionSort, string> = {
  rarest: 'Rarest first',
  commonest: 'Most common first',
  latest: 'Latest first',
  oldest: 'Oldest first',
  name: 'Name, A to Z',
  'name-reversed': 'Name, Z to A',
}

/** The items whose name or description holds the text, ignoring capitals. */
export function searchItems(items: OwnedItem[], text: string): OwnedItem[] {
  const wanted = text.trim().toLowerCase()
  return items.filter(
    ({ name, description }) =>
      name.toLowerCase().includes(wanted) || description.toLowerCase().includes(wanted),
  )
}

/** A sorted copy; equal ones by name. */
export function sortItems(items: OwnedItem[], sort: CollectionSort, rarities: RarityProgress[]): OwnedItem[] {
  const place = new Map(rarities.map((rarity, index) => [rarity.id, index]))
  const byRarity = (a: OwnedItem, b: OwnedItem) => (place.get(a.rarityId) ?? 0) - (place.get(b.rarityId) ?? 0)
  const byTime = (a: OwnedItem, b: OwnedItem) => Date.parse(a.unlockedAt) - Date.parse(b.unlockedAt)
  const byName = (a: OwnedItem, b: OwnedItem) => a.name.localeCompare(b.name)
  const orders: Record<CollectionSort, (a: OwnedItem, b: OwnedItem) => number> = {
    rarest: (a, b) => byRarity(b, a),
    commonest: byRarity,
    latest: (a, b) => byTime(b, a),
    oldest: byTime,
    name: byName,
    'name-reversed': (a, b) => byName(b, a),
  }
  return [...items].sort((a, b) => orders[sort](a, b) || byName(a, b))
}
