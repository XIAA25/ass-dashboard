import { useState, type FormEvent } from 'react'
import { order, wantNoFood } from '../api/dinner'
import { toUserMessage } from '../api/errors'
import type { DinnerParticipant, DinnerPoll } from '../api/types'
import { AnswerList, Button, ErrorMessage, RadioRow, Section, TextArea } from '../components/ui'
import { MapLink } from './MapLink'
import { useDinnerAction } from './useDinnerAction'

/** Order from the shortlist, whether or not you voted; the order can be changed while ordering is open. */
export function Order({ poll, mine }: { poll: DinnerPoll; mine: DinnerParticipant | undefined }) {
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
    <Section label="Your order">
      <p role="status" className="-mt-4 mb-6 text-sm text-fg-subtle">
        {mine?.optedOut
          ? 'You don’t want food. Changed your mind? Just order.'
          : saved !== null
            ? 'Your order is in. You can still change it.'
            : 'Choose where you want to eat and write down exactly what.'}
      </p>
      <form onSubmit={handleSubmit}>
        <AnswerList label="Restaurant">
          {shortlist.map((option) => (
            <RadioRow
              key={option.restaurantId}
              name="dinner-restaurant"
              checked={restaurantId === option.restaurantId}
              onSelect={() => setDraftRestaurant(option.restaurantId)}
              trailing={option.mapsUrl && <MapLink name={option.name} url={option.mapsUrl} />}
            >
              {option.name}
            </RadioRow>
          ))}
        </AnswerList>
        <div className="mt-6">
          <TextArea
            id="dinner-order"
            label="What you want"
            hint="Exactly as the restaurant should hear it: size, sauce, drinks."
            maxLength={500}
            value={text}
            onChange={(event) => setDraftText(event.target.value)}
          />
        </div>
        {error !== null && (
          <div className="mt-5">
            <ErrorMessage>{toUserMessage(error)}</ErrorMessage>
          </div>
        )}
        <div className="mt-6 flex flex-wrap items-center gap-x-7 gap-y-2">
          <Button type="submit" disabled={busy || restaurantId === null || text.trim() === '' || !changed}>
            {saved !== null ? 'Change my order' : 'Send my order'}
          </Button>
          {!mine?.optedOut && (
            <Button type="button" variant="text" disabled={busy} onClick={() => void send(wantNoFood)}>
              I don’t want food
            </Button>
          )}
        </div>
      </form>
    </Section>
  )
}
