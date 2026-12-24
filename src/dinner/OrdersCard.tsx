import type { DinnerPoll } from '../api/types'
import { Section } from '../components/ui'
import { MapLink } from './MapLink'
import { wantsFood } from './words'

/** The orders by restaurant, ready to read out on the phone. */
export function OrdersCard({ poll }: { poll: DinnerPoll }) {
  const eating = poll.participants.filter(wantsFood)
  const ordered = eating.filter((participant) => participant.orderRestaurantId !== null)
  const missing = eating.filter((participant) => participant.orderRestaurantId === null)
  const restaurants = poll.options.filter((option) =>
    ordered.some((participant) => participant.orderRestaurantId === option.restaurantId),
  )

  return (
    <Section className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h2 className="text-lg font-medium">Orders</h2>
        <p className="text-[13px] text-fg-muted">
          {eating.length === 0 ? 'Nobody ordered.' : `${ordered.length} of ${eating.length} ordered.`}
          {missing.length > 0 &&
            ` ${poll.phase === 'CLOSED' ? 'No order from' : 'Still to order'}: ${missing.map((participant) => participant.username).join(', ')}.`}
        </p>
      </div>
      {restaurants.map((restaurant) => {
        const orders = ordered.filter(
          (participant) => participant.orderRestaurantId === restaurant.restaurantId,
        )
        return (
          <section key={restaurant.restaurantId} aria-label={`Orders at ${restaurant.name}`}>
            <div className="flex items-center gap-2">
              <h3 className="min-w-0 text-[15px] font-medium break-words">{restaurant.name}</h3>
              <span className="shrink-0 text-[13px] text-fg-subtle">
                {orders.length === 1 ? '1 order' : `${orders.length} orders`}
              </span>
              {restaurant.mapsUrl && <MapLink name={restaurant.name} url={restaurant.mapsUrl} />}
            </div>
            <ul className="flex flex-col divide-y divide-border">
              {orders.map((participant) => (
                <li key={participant.userId} className="flex flex-col gap-0.5 py-2">
                  <span className="text-[15px] break-words whitespace-pre-line">{participant.orderText}</span>
                  <span className="text-[13px] text-fg-subtle">{participant.username}</span>
                </li>
              ))}
            </ul>
          </section>
        )
      })}
    </Section>
  )
}
