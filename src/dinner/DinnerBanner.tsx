import { Link } from 'react-router'
import { useDinner } from '../api/dinner'
import { Banner } from '../components/ui'
import { clockTime } from './words'

/** On the board, while a poll runs: what to do and until when. Someone who wants no food is left alone. */
export function DinnerBanner({ me }: { me: number }) {
  const poll = useDinner().data?.poll
  if (!poll || poll.phase === 'CLOSED' || poll.hidden) return null
  const mine = poll.participants.find((participant) => participant.userId === me)
  if (mine?.optedOut) return null

  const voting = poll.phase === 'VOTING'
  const answered = voting ? mine !== undefined : mine !== undefined && mine.orderRestaurantId !== null
  const until = clockTime(voting ? poll.votingEndsAt : poll.orderingEndsAt)
  const text = answered
    ? `Dinner: ${voting ? 'you voted' : 'you ordered'}. You can change it until ${until}.`
    : `Dinner: ${voting ? 'vote for a restaurant' : 'order your food'} before ${until}.`
  return (
    <Banner tone="info">
      {text}{' '}
      <Link to="/dinner" className="font-semibold whitespace-nowrap text-secondary-ink hover:underline">
        {answered ? 'See dinner' : voting ? 'Vote' : 'Order'}
      </Link>
    </Banner>
  )
}
