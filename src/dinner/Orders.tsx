import type { DinnerPoll } from '../api/types'
import { Section } from '../components/ui'
import { MapLink } from './MapLink'
import { wantsFood } from './words'

/** The orders by restaurant, ready to read out on the phone. */
export function Orders({ poll }: { poll: DinnerPoll }) {
  const eating = poll.participants.filter(wantsFood)
  const ordered = eating.filter((participant) => participant.orderRestaurantId !== null)
  const missing = eating.filter((participant) => participant.orderRestaurantId === null)
  const restaurants = poll.options.filter((option) =>
    ordered.some((participant) => participant.orderRestaurantId === option.restaurantId),
  )

  return (
    <Section title="Orders">
      <div className="flex flex-col gap-7">
        <p className="text-[15px] text-fg-muted">
          {eating.length === 0 ? 'Nobody ordered.' : `${ordered.length} of ${eating.length} ordered.`}
          {missing.length > 0 &&
            ` ${poll.phase === 'CLOSED' ? 'No order from' : 'Still to order'}: ${missing.map((participant) => participant.username).join(', ')}.`}
        </p>
        {restaurants.map((restaurant) => {
          const orders = ordered.filter(
            (participant) => participant.orderRestaurantId === restaurant.restaurantId,
          )
          return (
            <section key={restaurant.restaurantId} aria-label={`Orders at ${restaurant.name}`}>
              <div className="flex min-h-11 items-baseline gap-2">
                <h3 className="min-w-0 text-[15px] font-medium wrap-break-word">{restaurant.name}</h3>
                <span className="shrink-0 text-[13px] text-fg-subtle">
                  {orders.length === 1 ? '1 order' : `${orders.length} orders`}
                </span>
                {restaurant.mapsUrl && <MapLink name={restaurant.name} url={restaurant.mapsUrl} />}
              </div>
              <ul className="flex flex-col gap-3">
                {orders.map((participant) => (
                  <li key={participant.userId} className="flex flex-col">
                    <span className="text-[15px] wrap-break-word whitespace-pre-line">
                      {participant.orderText}
                    </span>
                    <span className="text-[13px] text-fg-subtle">{participant.username}</span>
                  </li>
                ))}
              </ul>
            </section>
          )
        })}
      </div>
    </Section>
  )
}
