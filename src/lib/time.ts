import { useEffect, useState } from 'react'

/** Re-renders every second, for running timers. */
export function useTick(intervalMs = 1000): number {
  const [tick, setTick] = useState(() => Date.now())
  useEffect(() => {
    const id = window.setInterval(() => setTick(Date.now()), intervalMs)
    return () => window.clearInterval(id)
  }, [intervalMs])
  return tick
}

/**
 * The server's current time, from the last board read: the server's `now`, plus the time elapsed on this device
 * since that read arrived. The device's clock may be minutes off; the time elapsed on it is still accurate.
 * While the queues are paused, time stands still at the pause.
 *
 * @param serverNow the board's `now`
 * @param receivedAt when that board arrived, on this device's clock (TanStack Query's `dataUpdatedAt`)
 */
export function serverTime(
  serverNow: string,
  receivedAt: number,
  pausedSince: string | null,
  tick: number,
): number {
  if (pausedSince) return Date.parse(pausedSince)
  return Date.parse(serverNow) + Math.max(0, tick - receivedAt)
}

/** 75 → "1:15", 3725 → "1:02:05". */
export function formatDuration(totalSeconds: number): string {
  const seconds = Math.max(0, Math.floor(totalSeconds))
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  const s = String(seconds % 60).padStart(2, '0')
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`
}

/** Seconds from `from` to `to` (milliseconds since the epoch, or ISO strings). */
export function secondsBetween(from: number | string, to: number | string): number {
  const start = typeof from === 'string' ? Date.parse(from) : from
  const end = typeof to === 'string' ? Date.parse(to) : to
  return (end - start) / 1000
}
