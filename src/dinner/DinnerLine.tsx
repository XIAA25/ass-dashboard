import { Link } from 'react-router'
import { useDinner } from '../api/dinner'
import { clockTime } from './words'

/** One line on the board while a poll runs: until when, and the way there. Someone who wants no food is left alone. */
export function DinnerLine({ me }: { me: number }) {
  const poll = useDinner().data?.poll
  if (!poll || poll.phase === 'CLOSED' || poll.hidden) return null
  const mine = poll.participants.find((participant) => participant.userId === me)
  if (mine?.optedOut) return null

  const voting = poll.phase === 'VOTING'
  const answered = mine !== undefined && (voting || mine.orderRestaurantId !== null)
  const until = clockTime(voting ? poll.votingEndsAt : poll.orderingEndsAt)
  const did = voting ? 'You voted.' : 'You ordered.'
  return (
    <p role="status" className="text-sm text-fg-subtle">
      {voting ? 'Dinner vote closes' : 'Dinner orders close'} at {until}. {answered && `${did} `}
      <Link
        to="/dinner"
        // As high as a thumb needs, without making the line itself higher.
        className="relative whitespace-nowrap text-fg underline underline-offset-3 after:absolute after:-inset-x-2 after:-inset-y-3"
      >
        {answered ? 'Change it' : voting ? 'Vote' : 'Order'}
      </Link>
    </p>
  )
}
