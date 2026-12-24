import { useQueryClient } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { createRestaurant, dinnerKeys, updateRestaurant } from '../api/dinner'
import { toUserMessage } from '../api/errors'
import type { Restaurant } from '../api/types'
import { Button, ErrorMessage, Popup, TextField } from '../components/ui'

export function RestaurantPopup({
  restaurant,
  onClose,
}: {
  /** The restaurant to edit; null adds a new one. */
  restaurant: Restaurant | null
  onClose: () => void
}) {
  const queryClient = useQueryClient()
  const [name, setName] = useState(restaurant?.name ?? '')
  const [mapsUrl, setMapsUrl] = useState(restaurant?.mapsUrl ?? '')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<unknown>(null)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setBusy(true)
    setError(null)
    const fields = { name, mapsUrl: mapsUrl.trim() || null }
    try {
      if (restaurant) await updateRestaurant({ ...restaurant, ...fields })
      else await createRestaurant(fields)
      // Awaited, so the list already shows the change when the popup closes. The poll shows names too.
      void queryClient.invalidateQueries({ queryKey: dinnerKeys.current })
      await queryClient.invalidateQueries({ queryKey: dinnerKeys.restaurants })
      onClose()
    } catch (failure) {
      setError(failure)
      setBusy(false)
    }
  }

  return (
    <Popup
      title={restaurant ? restaurant.name : 'Add a restaurant'}
      detail={restaurant && 'Edit this restaurant'}
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-[22px]">
        <TextField
          id="restaurant-name"
          label="Name"
          value={name}
          maxLength={80}
          required
          autoComplete="off"
          onChange={(event) => setName(event.target.value)}
        />
        <TextField
          id="restaurant-map"
          label="Map link (optional)"
          inputMode="url"
          placeholder="https://"
          hint="For example the link Google Maps gives under Share."
          value={mapsUrl}
          maxLength={500}
          autoComplete="off"
          onChange={(event) => setMapsUrl(event.target.value)}
        />
        {error !== null && <ErrorMessage>{toUserMessage(error)}</ErrorMessage>}
        <Button type="submit" disabled={busy || name.trim() === ''}>
          {restaurant ? 'Save' : 'Add the restaurant'}
        </Button>
      </form>
    </Popup>
  )
}
