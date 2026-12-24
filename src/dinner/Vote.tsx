import { useState } from 'react'
import { vote, wantNoFood } from '../api/dinner'
import { toUserMessage } from '../api/errors'
import type { DinnerParticipant, DinnerPoll } from '../api/types'
import { AnswerList, AnswerRow, Button, ErrorMessage, Section } from '../components/ui'
import { MapLink } from './MapLink'
import { useDinnerAction } from './useDinnerAction'
import { RANKS, restaurantName } from './words'

/** Rank up to three restaurants by tapping them in order; the vote can be changed while voting is open. */
export function Vote({ poll, mine }: { poll: DinnerPoll; mine: DinnerParticipant | undefined }) {
  const saved = mine?.choiceIds ?? []
  // The ranking being made; null while it is still the saved one.
  const [draft, setDraft] = useState<number[] | null>(null)
  const { run, busy, error } = useDinnerAction()
  const choices = draft ?? saved
  // By name: in the order of the points the rows would move while someone taps them.
  const options = [...poll.options].sort((a, b) => a.name.localeCompare(b.name))

  function toggle(id: number) {
    setDraft(choices.includes(id) ? choices.filter((choice) => choice !== id) : [...choices, id])
  }

  async function send(change: () => Promise<void>) {
    if (await run(change)) setDraft(null)
  }

  return (
    <Section label="Your vote">
      <p role="status" className="-mt-4 mb-6 text-sm text-fg-subtle">
        {mine?.optedOut
          ? 'You don’t want food. Changed your mind? Just vote.'
          : saved.length > 0
            ? `You voted: ${saved.map((id) => restaurantName(poll.options, id)).join(', ')}.`
            : 'Tap up to three, your favourite first.'}
      </p>
      <AnswerList label="Restaurants to vote for">
        {options.map((option) => {
          const rank = choices.indexOf(option.restaurantId)
          const chosen = rank >= 0
          return (
            <AnswerRow
              key={option.restaurantId}
              chosen={chosen}
              mark={chosen ? RANKS[rank] : undefined}
              disabled={busy || (!chosen && choices.length === RANKS.length)}
              onToggle={() => toggle(option.restaurantId)}
              trailing={option.mapsUrl && <MapLink name={option.name} url={option.mapsUrl} />}
            >
              {option.name}
            </AnswerRow>
          )
        })}
      </AnswerList>
      {error !== null && (
        <div className="mt-5">
          <ErrorMessage>{toUserMessage(error)}</ErrorMessage>
        </div>
      )}
      <div className="mt-6 flex flex-wrap items-center gap-x-7 gap-y-2">
        <Button
          disabled={busy || choices.length === 0 || draft === null || draft.join() === saved.join()}
          onClick={() => void send(() => vote(choices))}
        >
          {saved.length > 0 ? 'Change my vote' : 'Send my vote'}
        </Button>
        {!mine?.optedOut && (
          <Button variant="text" disabled={busy} onClick={() => void send(wantNoFood)}>
            I don’t want food
          </Button>
        )}
      </div>
    </Section>
  )
}
