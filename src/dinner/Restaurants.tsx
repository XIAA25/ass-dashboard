import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { dinnerKeys, updateRestaurant, useRestaurants } from '../api/dinner'
import { toUserMessage } from '../api/errors'
import type { Restaurant } from '../api/types'
import { Button, ErrorMessage, List, ListRow, Section, Spinner, Switch } from '../components/ui'
import { RestaurantPopup } from './RestaurantPopup'

/** The admin's restaurants. There is no delete: past dinners refer to them, so they are only switched off. */
export function Restaurants() {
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
    <Section
      title="Restaurants"
      control={
        <Button variant="add" onClick={() => setEditing('new')}>
          Add a restaurant
        </Button>
      }
    >
      {error !== null && <ErrorMessage>{toUserMessage(error)}</ErrorMessage>}
      {restaurants.isPending ? (
        <Spinner />
      ) : restaurants.isError && !restaurants.data ? (
        <ErrorMessage>{toUserMessage(restaurants.error)}</ErrorMessage>
      ) : list.length === 0 ? (
        <p className="text-[15px] text-fg-subtle">No restaurants yet. Add the first one.</p>
      ) : (
        <List label="Restaurants">
          {list.map((restaurant) => (
            <ListRow
              key={restaurant.id}
              title={restaurant.name}
              detail={detailOf(restaurant)}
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
        </List>
      )}
      {(editing === 'new' || edited) && (
        <RestaurantPopup restaurant={edited} onClose={() => setEditing(null)} />
      )}
      <p className="mt-3 text-[13px] text-fg-subtle">
        The next poll has the ones that are on. A poll that has started keeps its own.
      </p>
    </Section>
  )
}

function detailOf({ enabled, mapsUrl }: Restaurant): string {
  if (!enabled) return mapsUrl ? 'Off, with a map link' : 'Off'
  return mapsUrl ? 'With a map link' : 'No map link'
}
