import { useMe } from '../api/auth'
import { useDinner } from '../api/dinner'
import { toUserMessage } from '../api/errors'
import { isAdmin, type DinnerPoll } from '../api/types'
import { useLoginLapsed } from '../auth/useLoginLapsed'
import { ErrorMessage, Page, Spinner } from '../components/ui'
import { formatDuration, secondsBetween, serverTime, useTick } from '../lib/time'
import { Order } from './Order'
import { Orders } from './Orders'
import { Points } from './Points'
import { Restaurants } from './Restaurants'
import { RunPoll } from './RunPoll'
import { Vote } from './Vote'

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
    <Page title="Dinner" width="form" detail={poll && timeLeft(poll, now)}>
      {dinner.isError && (
        <ErrorMessage>{toUserMessage(dinner.error)} Showing the last known state.</ErrorMessage>
      )}
      {!poll && <p className="-mt-3 text-[15px] text-fg-subtle">There is no dinner poll now.</p>}
      {/* Keyed by poll: a choice not sent yet belongs to the poll it was made in. */}
      {poll?.phase === 'VOTING' && !poll.hidden && <Vote key={poll.id} poll={poll} mine={mine} />}
      {poll?.phase === 'ORDERING' && !poll.hidden && <Order key={poll.id} poll={poll} mine={mine} />}
      {poll && poll.phase !== 'VOTING' && <Orders poll={poll} />}
      {poll && <Points poll={poll} />}
      {isAdmin(me) && (
        <>
          <RunPoll poll={poll} />
          <Restaurants />
        </>
      )}
    </Page>
  )
}

function timeLeft(poll: DinnerPoll, now: number): string {
  if (poll.phase === 'CLOSED') return 'The poll is closed'
  const voting = poll.phase === 'VOTING'
  const left = formatDuration(secondsBetween(now, voting ? poll.votingEndsAt : poll.orderingEndsAt))
  return `${left} left to ${voting ? 'vote' : 'order'}`
}
