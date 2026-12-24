import { useState } from 'react'
import type { DinnerPoll } from '../api/types'
import { List, ListRow, Popup, Section } from '../components/ui'
import { RANKS } from './words'

/** The points so far or, after voting, the result; a restaurant opens to show who chose it. */
export function Points({ poll }: { poll: DinnerPoll }) {
  const [openId, setOpenId] = useState<number | null>(null)
  const withPoints = poll.options.filter((option) => option.points > 0)
  const open = withPoints.find((option) => option.restaurantId === openId)
  const noFood = poll.participants.filter((participant) => participant.optedOut)

  const votersFor = (restaurantId: number, rank: number) =>
    poll.participants.filter((participant) => participant.choiceIds[rank] === restaurantId)

  return (
    <Section title={poll.phase === 'VOTING' ? 'Points so far' : 'Points'}>
      {withPoints.length === 0 ? (
        <p className="text-[15px] text-fg-subtle">
          {poll.phase === 'VOTING' ? 'No votes yet.' : 'Nobody voted, so there is nothing to order.'}
        </p>
      ) : (
        <List label="Points">
          {withPoints.map((option) => (
            <ListRow
              key={option.restaurantId}
              title={option.name}
              detail={option.shortlisted ? 'Shortlisted' : undefined}
              value={String(option.points)}
              arrow={false}
              onSelect={() => setOpenId(option.restaurantId)}
            />
          ))}
        </List>
      )}
      {noFood.length > 0 && (
        <p className="mt-3 text-[13px] text-fg-subtle">
          No food for: {noFood.map((participant) => participant.username).join(', ')}.
        </p>
      )}
      {open && (
        <Popup
          title={open.name}
          detail={`${open.points} ${open.points === 1 ? 'point' : 'points'}`}
          onClose={() => setOpenId(null)}
        >
          <dl className="mt-5 flex flex-col gap-4">
            {RANKS.map((label, rank) => (
              <div key={label}>
                <dt className="text-[13px] text-fg-subtle">{label} choice of</dt>
                <dd className="text-[15px]">
                  {votersFor(open.restaurantId, rank)
                    .map((participant) => participant.username)
                    .join(', ') || 'Nobody'}
                </dd>
              </div>
            ))}
          </dl>
        </Popup>
      )}
    </Section>
  )
}
