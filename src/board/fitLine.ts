/** One player on a line, by how much room they take in pixels. */
export interface LineEntry {
  /** With their whole name. */
  full: number
  /** With their name cut to a few letters; the position, the time and the labels are never cut. */
  least: number
}

/**
 * Who is shown on the one line a row has for its queue or its players (DESIGN.md, Board): whoever fits from the front,
 * always the player themself, and "+9" for everyone left out. The line never wraps and never grows.
 *
 * @returns the places in `entries` to show, and how many are left out. The names may still have to be cut to fit.
 */
export function fitLine({
  entries,
  mine,
  room,
  gap,
  tail = 0,
  more,
}: {
  entries: LineEntry[]
  /** The player's own place in `entries`, or -1. */
  mine: number
  /** How wide the line is. */
  room: number
  /** The space between two things on it. */
  gap: number
  /** What always stands at the end ("1 seat free"). */
  tail?: number
  /** How wide "+9" is, for a number of people left out. */
  more: (count: number) => number
}): { shown: number[]; hidden: number } {
  const everyone = entries.map((_, index) => index)

  /** The first `count`, and the player themself if they are further back. */
  const front = (count: number) => everyone.filter((index) => index < count || index === mine)

  const fits = (shown: number[], size: keyof LineEntry) => {
    const hidden = entries.length - shown.length
    const widths = shown.map((index) => entries[index]?.[size] ?? 0)
    if (hidden > 0) widths.push(more(hidden))
    if (tail > 0) widths.push(tail)
    const total = widths.reduce((sum, width) => sum + width, 0)
    return total + gap * Math.max(0, widths.length - 1) <= room
  }

  const result = (shown: number[]) => ({ shown, hidden: entries.length - shown.length })

  for (let count = entries.length; count > 0; count--) {
    if (fits(front(count), 'full')) return result(front(count))
  }
  // Not even one with a whole name: cut names, as long as the first in line fits next to the player themself.
  if (mine < 0 || fits(front(1), 'least')) return result(front(1))
  return result(front(0))
}
