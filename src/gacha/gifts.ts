import { counted } from '../achievements/words'
import type { Gift } from '../api/types'

/** What an admin gives: "500 coins", "1 free pull", "5 Rare creations". */
export function giftWords(
  { kind, amount, rarityName }: Pick<Gift, 'kind' | 'amount' | 'rarityName'>,
  currencyName: string,
): string {
  switch (kind) {
    case 'COINS':
      return `${amount.toLocaleString()} ${currencyName}`
    case 'FREE_PULLS':
      return counted(amount, 'free pull', 'free pulls')
    case 'CREATIONS':
      return counted(amount, `${rarityName} creation`, `${rarityName} creations`)
  }
}

/** Gifts of the same kind together, in the order they first appear: two of 5 free pulls are 10 free pulls. */
export function addedUp(gifts: Gift[]): Gift[] {
  const totals = new Map<string, Gift>()
  for (const gift of gifts) {
    const key = `${gift.kind} ${gift.rarityName}`
    const total = totals.get(key)
    totals.set(key, total ? { ...total, amount: total.amount + gift.amount } : gift)
  }
  return [...totals.values()]
}
