import { useState } from 'react'
import { vote, wantNoFood } from '../api/dinner'
import { toUserMessage } from '../api/errors'
import type { DinnerParticipant, DinnerPoll } from '../api/types'
import { Button, Section, ErrorMessage } from '../components/ui'
import { MapLink } from './MapLink'
import { useDinnerAction } from './useDinnerAction'
import { RANKS, restaurantName } from './words'

/** Rank up to three restaurants by tapping them in order; the vote can be changed while voting is open. */
export function VoteCard({ poll, mine }: { poll: DinnerPoll; mine: DinnerParticipant | undefined }) {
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
    <Section className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h2 className="text-lg font-medium">Your vote</h2>
        <p role="status" className="text-[13px] text-fg-muted">
          {mine?.optedOut
            ? 'You don’t want food. Changed your mind? Just vote.'
            : saved.length > 0
              ? `You voted: ${saved.map((id) => restaurantName(poll.options, id)).join(', ')}.`
              : 'Tap up to three restaurants, your favourite first. They get 3, 2 and 1 points.'}
        </p>
      </div>
      <ul aria-label="Restaurants to vote for" className="flex flex-col gap-2">
        {options.map((option) => {
          const rank = choices.indexOf(option.restaurantId)
          const chosen = rank >= 0
          return (
            <li key={option.restaurantId} className="flex items-center gap-1">
              <button
                type="button"
                aria-pressed={chosen}
                disabled={busy || (!chosen && choices.length === RANKS.length)}
                onClick={() => toggle(option.restaurantId)}
                className={`flex min-h-12 min-w-0 flex-1 items-center gap-3 rounded-lg border px-3 text-left text-[15px] font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
                  chosen
                    ? 'border-primary bg-primary-soft'
                    : 'border-border-strong enabled:hover:bg-surface-2'
                }`}
              >
                <span className="min-w-0 flex-1 break-words">{option.name}</span>
                {chosen && (
                  <span className="shrink-0 text-[13px] font-medium text-primary-ink">{RANKS[rank]}</span>
                )}
              </button>
              {option.mapsUrl && <MapLink name={option.name} url={option.mapsUrl} />}
            </li>
          )
        })}
      </ul>
      {error !== null && <ErrorMessage>{toUserMessage(error)}</ErrorMessage>}
      <Button
        disabled={busy || choices.length === 0 || draft === null || draft.join() === saved.join()}
        onClick={() => void send(() => vote(choices))}
      >
        {saved.length > 0 ? 'Change my vote' : 'Send my vote'}
      </Button>
      {!mine?.optedOut && (
        <Button variant="ghost" disabled={busy} onClick={() => void send(wantNoFood)}>
          I don’t want food
        </Button>
      )}
    </Section>
  )
}
