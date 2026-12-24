import { useState, type FormEvent } from 'react'
import { order, wantNoFood } from '../api/dinner'
import { toUserMessage } from '../api/errors'
import type { DinnerParticipant, DinnerPoll } from '../api/types'
import { Button, Section, ErrorMessage, TextArea } from '../components/ui'
import { MapLink } from './MapLink'
import { useDinnerAction } from './useDinnerAction'

/** Order from the shortlist, whether or not you voted; the order can be changed while ordering is open. */
export function OrderCard({ poll, mine }: { poll: DinnerPoll; mine: DinnerParticipant | undefined }) {
  const shortlist = poll.options.filter((option) => option.shortlisted)
  // What was changed since the last save; null: nothing.
  const [draftRestaurant, setDraftRestaurant] = useState<number | null>(null)
  const [draftText, setDraftText] = useState<string | null>(null)
  const { run, busy, error } = useDinnerAction()

  const saved = mine?.orderRestaurantId ?? null
  const onlyOne = shortlist.length === 1 ? shortlist[0].restaurantId : null
  const restaurantId = draftRestaurant ?? saved ?? onlyOne
  const text = draftText ?? mine?.orderText ?? ''
  const changed = restaurantId !== saved || text.trim() !== (mine?.orderText ?? '')

  async function send(change: () => Promise<void>) {
    if (await run(change)) {
      setDraftRestaurant(null)
      setDraftText(null)
    }
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (restaurantId !== null) void send(() => order(restaurantId, text))
  }

  return (
    <Section className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h2 className="text-lg font-medium">Your order</h2>
        <p role="status" className="text-[13px] text-fg-muted">
          {mine?.optedOut
            ? 'You don’t want food. Changed your mind? Just order.'
            : saved !== null
              ? 'Your order is in. You can still change it.'
              : 'Choose where you want to eat and write down exactly what.'}
        </p>
      </div>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1.5 text-[13px] font-medium text-fg-muted">Restaurant</legend>
          {shortlist.map((option) => (
            <div key={option.restaurantId} className="flex items-center gap-1">
              <label
                className={`flex min-h-12 min-w-0 flex-1 cursor-pointer items-center gap-3 rounded-lg border px-3 text-[15px] font-medium transition-colors ${
                  restaurantId === option.restaurantId
                    ? 'border-primary bg-primary-soft'
                    : 'border-border-strong hover:bg-surface-2'
                }`}
              >
                <input
                  type="radio"
                  name="dinner-restaurant"
                  className="size-4 shrink-0 accent-primary"
                  checked={restaurantId === option.restaurantId}
                  onChange={() => setDraftRestaurant(option.restaurantId)}
                />
                <span className="min-w-0 break-words">{option.name}</span>
              </label>
              {option.mapsUrl && <MapLink name={option.name} url={option.mapsUrl} />}
            </div>
          ))}
        </fieldset>
        <TextArea
          id="dinner-order"
          label="What you want"
          hint="Exactly as the restaurant should hear it: size, sauce, drinks."
          maxLength={500}
          value={text}
          onChange={(event) => setDraftText(event.target.value)}
        />
        {error !== null && <ErrorMessage>{toUserMessage(error)}</ErrorMessage>}
        <Button type="submit" disabled={busy || restaurantId === null || text.trim() === '' || !changed}>
          {saved !== null ? 'Change my order' : 'Send my order'}
        </Button>
        {!mine?.optedOut && (
          <Button type="button" variant="ghost" disabled={busy} onClick={() => void send(wantNoFood)}>
            I don’t want food
          </Button>
        )}
      </form>
    </Section>
  )
}
