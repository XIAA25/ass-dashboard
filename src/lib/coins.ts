/**
 * An amount of the arcade's currency: "1,200", or "1,205.05" when it isn't whole, which only the prestige bonus on
 * duplicates causes. Also hides the tiny errors of adding decimals in JavaScript.
 */
export function formatCoins(amount: number): string {
  const digits = Math.round(amount * 100) % 100 === 0 ? 0 : 2
  return amount.toLocaleString(undefined, { minimumFractionDigits: digits, maximumFractionDigits: digits })
}
