import { ArrowUpIcon } from './icons'

const LABEL =
  'inline-flex h-5 shrink-0 items-center rounded-full px-[7px] text-xs font-medium whitespace-nowrap'

/**
 * DESIGN.md: labels only for what changes a player's place. "Caught up" is information (secondary); "Priority" is
 * the admin's action (primary).
 */
export function CaughtUpChip({ count }: { count: number }) {
  return (
    <span
      className={`${LABEL} gap-[3px] bg-secondary-soft text-secondary-ink`}
      title={`Went ahead of others ${count} ${count === 1 ? 'time' : 'times'} for having played less`}
    >
      <ArrowUpIcon size={10} />
      Caught up
    </span>
  )
}

export function PriorityChip() {
  return (
    <span
      className={`${LABEL} bg-primary-soft text-primary-ink`}
      title="Moved to the front by the admin for their next turn"
    >
      Priority
    </span>
  )
}
