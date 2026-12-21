import { ArrowUpIcon } from './icons'

/**
 * DESIGN.md: chips only for what changes a player's place. "Caught up" is information (secondary); "Priority" is
 * the admin's action (primary).
 */
export function CaughtUpChip({ count }: { count: number }) {
  return (
    <span
      className="inline-flex h-6 shrink-0 items-center gap-1 rounded-full bg-secondary-soft px-2 text-xs font-semibold text-secondary-ink"
      title={`Went ahead of others ${count} ${count === 1 ? 'time' : 'times'} for having played less`}
    >
      <ArrowUpIcon size={11} />
      Caught up
    </span>
  )
}

export function PriorityChip() {
  return (
    <span
      className="inline-flex h-6 shrink-0 items-center rounded-full bg-primary-soft px-2 text-xs font-semibold text-primary-ink"
      title="Moved to the front by the admin for their next turn"
    >
      Priority
    </span>
  )
}
