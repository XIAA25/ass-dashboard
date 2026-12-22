import { useMe } from '../api/auth'
import { useDinner } from '../api/dinner'
import { toUserMessage } from '../api/errors'
import { isAdmin, type DinnerPoll } from '../api/types'
import { useLoginLapsed } from '../auth/useLoginLapsed'
import { ErrorMessage, Spinner } from '../components/ui'
import { formatDuration, secondsBetween, serverTime, useTick } from '../lib/time'
import { AdminPollCard } from './AdminPollCard'
import { OrderCard } from './OrderCard'
import { OrdersCard } from './OrdersCard'
import { PointsCard } from './PointsCard'
import { RestaurantsCard } from './RestaurantsCard'
import { VoteCard } from './VoteCard'
import { clockTime } from './words'

/** The dinner poll (DESIGN.md, Dinner): vote for a restaurant, order, and the list to phone the order in. */
export function DinnerPage() {
  const me = useMe().data
  const dinner = useDinner()
  const tick = useTick()
  useLoginLapsed(dinner.error)

  if (!me) return null
  if (dinner.isPending) return <Spinner />
  if (dinner.isError && !dinner.data) return <ErrorMessage>{toUserMessage(dinner.error)}</ErrorMessage>
  const poll = dinner.data.poll
  const now = serverTime(dinner.data.now, dinner.dataUpdatedAt, null, tick)
  const mine = poll?.participants.find((participant) => participant.userId === me.id)

  return (
    <div className="flex max-w-[720px] flex-col gap-5">
      <div className="flex flex-col gap-1">
        <h1 className="text-[28px] font-bold">Dinner</h1>
        <p className="text-[15px] text-fg-muted">
          {poll ? describe(poll, now) : 'There is no dinner poll now.'}
        </p>
      </div>
      {dinner.isError && (
        <ErrorMessage>{toUserMessage(dinner.error)} Showing the last known state.</ErrorMessage>
      )}
      {isAdmin(me) && <AdminPollCard poll={poll} />}
      {/* Keyed by poll: a choice not sent yet belongs to the poll it was made in. */}
      {poll?.phase === 'VOTING' && !poll.hidden && <VoteCard key={poll.id} poll={poll} mine={mine} />}
      {poll?.phase === 'ORDERING' && !poll.hidden && <OrderCard key={poll.id} poll={poll} mine={mine} />}
      {poll && poll.phase !== 'VOTING' && <OrdersCard poll={poll} />}
      {poll && <PointsCard poll={poll} />}
      {isAdmin(me) && <RestaurantsCard />}
    </div>
  )
}

function describe(poll: DinnerPoll, now: number): string {
  if (poll.phase === 'CLOSED') return 'The poll is closed.'
  const voting = poll.phase === 'VOTING'
  const until = voting ? poll.votingEndsAt : poll.orderingEndsAt
  return `${voting ? 'Vote' : 'Order'} before ${clockTime(until)} (${formatDuration(secondsBetween(now, until))} left).`
}
