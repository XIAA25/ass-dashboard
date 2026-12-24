import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { dinnerKeys, updateRestaurant, useRestaurants } from '../api/dinner'
import { toUserMessage } from '../api/errors'
import type { Restaurant } from '../api/types'
import { Button, Section, ErrorMessage, ListRow, Spinner, Switch } from '../components/ui'
import { RestaurantFormSheet } from './RestaurantFormSheet'

/** The admin's restaurants. There is no delete: past dinners refer to them, so they are only switched off. */
export function RestaurantsCard() {
  const restaurants = useRestaurants()
  const queryClient = useQueryClient()
  const [editing, setEditing] = useState<number | 'new' | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<unknown>(null)
  const list = restaurants.data ?? []
  const edited = list.find((restaurant) => restaurant.id === editing) ?? null

  async function setEnabled(restaurant: Restaurant, enabled: boolean) {
    setBusy(true)
    setError(null)
    try {
      await updateRestaurant({ ...restaurant, enabled })
    } catch (failure) {
      setError(failure)
    } finally {
      await queryClient.invalidateQueries({ queryKey: dinnerKeys.restaurants })
      setBusy(false)
    }
  }

  return (
    <Section className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 flex-1 basis-56 flex-col gap-1">
          <h2 className="text-lg font-medium">Restaurants</h2>
          <p className="text-[13px] text-fg-muted">
            The next poll has the ones that are on. A poll that has started keeps its own.
          </p>
        </div>
        <Button variant="secondary" onClick={() => setEditing('new')}>
          Add a restaurant
        </Button>
      </div>
      {error !== null && <ErrorMessage>{toUserMessage(error)}</ErrorMessage>}
      {restaurants.isPending ? (
        <Spinner />
      ) : restaurants.isError && !restaurants.data ? (
        <ErrorMessage>{toUserMessage(restaurants.error)}</ErrorMessage>
      ) : list.length === 0 ? (
        <p className="text-[15px] text-fg-subtle">No restaurants yet. Add the first one.</p>
      ) : (
        <ul aria-label="Restaurants" className="-mb-2 flex flex-col divide-y divide-border">
          {list.map((restaurant) => (
            <ListRow
              key={restaurant.id}
              title={restaurant.name}
              detail={`${restaurant.enabled ? '' : 'Off · '}${restaurant.mapsUrl ? 'With a map link' : 'No map link'}`}
              muted={!restaurant.enabled}
              onSelect={() => setEditing(restaurant.id)}
              trailing={
                <Switch
                  label={restaurant.name}
                  checked={restaurant.enabled}
                  disabled={busy}
                  onChange={(enabled) => void setEnabled(restaurant, enabled)}
                />
              }
            />
          ))}
        </ul>
      )}
      {(editing === 'new' || edited) && (
        <RestaurantFormSheet restaurant={edited} onClose={() => setEditing(null)} />
      )}
    </Section>
  )
}
