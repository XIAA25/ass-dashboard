/** Chances travel as hundredths of a percent (3800 is 38%), so they add up exactly; people read and type percentages. */

export const ALWAYS = 10_000

export function percentText(chance: number): string {
  return String(chance / 100)
}

/** Null when it is not a percentage from 0 to 100 with at most two decimals. A decimal comma is fine too. */
export function parsePercent(text: string): number | null {
  const plain = text.trim().replace(',', '.')
  if (!/^\d{1,3}(\.\d{1,2})?$/.test(plain)) return null
  const chance = Math.round(Number(plain) * 100)
  return chance <= ALWAYS ? chance : null
}
