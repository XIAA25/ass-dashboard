import { useState } from 'react'
import type { DinnerPoll } from '../api/types'
import { Section, ListRow, Sheet } from '../components/ui'
import { RANKS } from './words'

/** The points so far or, after voting, the result; a restaurant opens to show who chose it. */
export function PointsCard({ poll }: { poll: DinnerPoll }) {
  const [openId, setOpenId] = useState<number | null>(null)
  const withPoints = poll.options.filter((option) => option.points > 0)
  const open = withPoints.find((option) => option.restaurantId === openId)
  const noFood = poll.participants.filter((participant) => participant.optedOut)

  const votersFor = (restaurantId: number, rank: number) =>
    poll.participants.filter((participant) => participant.choiceIds[rank] === restaurantId)

  return (
    <Section className="flex flex-col gap-2">
      <h2 className="text-lg font-medium">Points</h2>
      {withPoints.length === 0 ? (
        <p className="text-[15px] text-fg-subtle">
          {poll.phase === 'VOTING' ? 'No votes yet.' : 'Nobody voted, so there is nothing to order.'}
        </p>
      ) : (
        <ul aria-label="Points" className="flex flex-col divide-y divide-border">
          {withPoints.map((option) => {
            const votes = RANKS.reduce((sum, _, rank) => sum + votersFor(option.restaurantId, rank).length, 0)
            return (
              <ListRow
                key={option.restaurantId}
                title={option.name}
                detail={`${votes === 1 ? '1 vote' : `${votes} votes`}${option.shortlisted ? ' · Shortlisted' : ''}`}
                onSelect={() => setOpenId(option.restaurantId)}
                trailing={
                  <span className="shrink-0 text-[15px] font-medium tabular-nums">
                    {option.points} {option.points === 1 ? 'point' : 'points'}
                  </span>
                }
              />
            )
          })}
        </ul>
      )}
      {noFood.length > 0 && (
        <p className="text-[13px] text-fg-subtle">
          No food for: {noFood.map((participant) => participant.username).join(', ')}.
        </p>
      )}
      {open && (
        <Sheet
          title={open.name}
          subtitle={`${open.points} ${open.points === 1 ? 'point' : 'points'}`}
          onClose={() => setOpenId(null)}
        >
          <dl className="flex flex-col gap-3 pb-4">
            {RANKS.map((label, rank) => (
              <div key={label}>
                <dt className="text-[13px] font-medium text-fg-subtle">{label} choice of</dt>
                <dd className="text-[15px]">
                  {votersFor(open.restaurantId, rank)
                    .map((participant) => participant.username)
                    .join(', ') || 'Nobody'}
                </dd>
              </div>
            ))}
          </dl>
        </Sheet>
      )}
    </Section>
  )
}
