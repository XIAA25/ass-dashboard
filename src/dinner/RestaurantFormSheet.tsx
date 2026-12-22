import { useQueryClient } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { createRestaurant, dinnerKeys, updateRestaurant } from '../api/dinner'
import { toUserMessage } from '../api/errors'
import type { Restaurant } from '../api/types'
import { Button, ErrorMessage, Sheet, TextField } from '../components/ui'

const FORM_ID = 'restaurant-form'

export function RestaurantFormSheet({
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
      // Awaited, so the list already shows the change when the sheet closes. The poll shows names too.
      void queryClient.invalidateQueries({ queryKey: dinnerKeys.current })
      await queryClient.invalidateQueries({ queryKey: dinnerKeys.restaurants })
      onClose()
    } catch (failure) {
      setError(failure)
      setBusy(false)
    }
  }

  return (
    <Sheet
      title={restaurant ? `Edit ${restaurant.name}` : 'Add a restaurant'}
      onClose={onClose}
      footer={
        <>
          {error !== null && <ErrorMessage>{toUserMessage(error)}</ErrorMessage>}
          <Button type="submit" form={FORM_ID} size="lg" disabled={busy || name.trim() === ''}>
            {restaurant ? 'Save changes' : 'Add the restaurant'}
          </Button>
        </>
      }
    >
      <form id={FORM_ID} onSubmit={handleSubmit} className="flex flex-col gap-5 pb-2">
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
      </form>
    </Sheet>
  )
}
