import { formatDuration, secondsBetween } from '../lib/time'

/** Time played since `since`. Takes its colour from the surrounding text. */
export function Elapsed({ since, now, className = '' }: { since: string; now: number; className?: string }) {
  return <span className={`timer ${className}`}>{formatDuration(secondsBetween(since, now))}</span>
}

/** Time left until `until`. */
export function Countdown({
  until,
  now,
  className = '',
}: {
  until: string
  now: number
  className?: string
}) {
  const left = secondsBetween(now, until)
  return <span className={`timer ${className}`}>{left > 0 ? formatDuration(left) : '0:00'}</span>
}
