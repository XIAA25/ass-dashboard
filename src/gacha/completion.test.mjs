// npm test: Node's own test runner, which reads the TypeScript as it is.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { idealNumbers, pullsToGetAll, rarestIndex } from './completion.ts'

const rarity = (pullPercent, creationPercent, items) => ({
  pullChance: Math.round(pullPercent * 100),
  maxCreationChance: Math.round(creationPercent * 100),
  items,
})

/** What an installation starts with (gacha spec, G-D3), with this many transcendentals. */
const defaults = (transcendentals) => [
  rarity(38, 20, 74),
  rarity(26, 19, 61),
  rarity(17, 18, 50),
  rarity(9.5, 17, 37),
  rarity(5, 16, 27),
  rarity(2.5, 15, 19),
  rarity(1, 14, 12),
  rarity(0.5, 13, 9),
  rarity(0.25, 12, 6),
  rarity(0.15, 11, 5),
  rarity(0.1, 10, transcendentals),
]
const allOf = (rarities) =>
  pullsToGetAll(
    rarities,
    rarities.map((one) => one.items),
  )
const near = (actual, expected, share = 0.001) =>
  assert.ok(Math.abs(actual - expected) <= expected * share, `${actual} is not about ${expected}`)

test('one rarity: a single item takes 1 / its chance, more items take longer because of duplicates', () => {
  near(allOf([rarity(1, 0, 1)]), 100)
  // 3 items: 3/3 + 3/2 + 3/1 pulls.
  near(allOf([rarity(100, 0, 3)]), 5.5)
})

test('several rarities fill up side by side', () => {
  // Two halves with 2 items each are 4 items with equal chances: 4/4 + 4/3 + 4/2 + 4/1 pulls.
  near(allOf([rarity(50, 0, 2), rarity(50, 0, 2)]), 25 / 3)
})

test('pulls that become a creation give no item', () => {
  near(allOf([rarity(100, 50, 1)]), 2)
})

test('the total is what playing it out gives', () => {
  const rarities = [rarity(70, 20, 8), rarity(25, 10, 4), rarity(5, 0, 2)]
  // A fixed series of random numbers, so the test never fails by chance.
  let seed = 1
  const random = () => (seed = (seed * 48271) % 2147483647) / 2147483647
  const rounds = 20_000
  let pulls = 0
  for (let round = 0; round < rounds; round++) {
    const missing = rarities.map((one) => new Set(Array(one.items).keys()))
    while (missing.some((items) => items.size > 0)) {
      pulls++
      let roll = random() * 10_000
      const index = rarities.findIndex((one) => (roll -= one.pullChance) < 0)
      if (index < 0 || random() * 10_000 < rarities[index].maxCreationChance) continue
      missing[index].delete(Math.floor(random() * rarities[index].items))
    }
  }
  near(allOf(rarities), pulls / rounds, 0.02)
})

test('the rarest rarity with an item keeps its number, and the others follow', () => {
  const { basis, items } = idealNumbers(defaults(0), null)
  assert.equal(basis.index, 9)
  assert.equal(basis.items, 5)
  near(basis.pulls, 8552)
  assert.deepEqual(items, [396, 288, 202, 125, 74, 42, 20, 12, 7, 5, 4])
  assert.deepEqual(idealNumbers(defaults(1), null).items, [70, 52, 37, 23, 14, 9, 4, 3, 2, 1, 1])
})

test('a planned number counts for the rarest rarity, whatever it has now', () => {
  const planned = idealNumbers(defaults(0), 2)
  assert.equal(planned.basis.index, 10)
  assert.deepEqual(planned.items, [176, 129, 91, 57, 34, 20, 10, 6, 4, 3, 2])
  assert.deepEqual(idealNumbers(defaults(7), 2), planned)
})

test('the chance decides which is the rarest, not the order', () => {
  assert.equal(rarestIndex([rarity(1, 0, 3), rarity(99, 0, 3)]), 0)
  assert.equal(idealNumbers([rarity(1, 0, 3), rarity(99, 0, 3)], null).items[0], 3)
})

test('items that cannot be pulled are left out', () => {
  const rarities = [rarity(100, 0, 3), rarity(0, 0, 5), { ...rarity(0, 0, 5), pullChance: null }]
  const { basis, items } = idealNumbers(rarities, null)
  assert.equal(basis.index, 0)
  assert.deepEqual(items, [3, null, null])
  near(allOf(rarities), 5.5)
})

test('without any item there is nothing to compare with', () => {
  assert.deepEqual(idealNumbers([rarity(100, 0, 0)], null), { basis: null, items: [null] })
  assert.equal(allOf([rarity(100, 0, 0)]), null)
})
