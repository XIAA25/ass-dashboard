import { useState } from 'react'
import { dinnerPollAction, setDinnerHidden, type DinnerPollAction } from '../api/dinner'
import { toUserMessage } from '../api/errors'
import type { DinnerPoll } from '../api/types'
import { Button, ErrorMessage, Question, Section } from '../components/ui'
import { useDinnerAction } from './useDinnerAction'

const QUESTIONS: Record<DinnerPollAction, { title: string; text: string; yes: string }> = {
  start: {
    title: 'Start a dinner poll?',
    text: 'Everyone can vote right away. Players who were here in the last half hour and turned on Discord messages get one.',
    yes: 'Start the poll',
  },
  'close-voting': {
    title: 'End voting now?',
    text: 'Nobody can vote after this. The best two restaurants are shortlisted and ordering opens, or the poll closes if nobody voted.',
    yes: 'End voting',
  },
  'close-ordering': {
    title: 'End ordering now?',
    text: 'Nobody can order or change their order after this.',
    yes: 'End ordering',
  },
}

const ACTION_WORDS: Record<DinnerPollAction, string> = {
  start: 'Start a dinner poll',
  'close-voting': 'End voting now',
  'close-ordering': 'End ordering now',
}

/** The admin runs the poll from here. */
export function RunPoll({ poll }: { poll: DinnerPoll | null }) {
  // Asked first: starting sends messages, and an ended phase cannot be opened again.
  const [asking, setAsking] = useState<DinnerPollAction | null>(null)
  const { run, busy, error } = useDinnerAction()
  const next: DinnerPollAction =
    poll?.phase === 'VOTING' ? 'close-voting' : poll?.phase === 'ORDERING' ? 'close-ordering' : 'start'

  return (
    <Section title="Run the poll">
      <p className="text-[15px] text-fg-muted">
        {poll?.hidden
          ? 'Hidden: players don’t see this poll and nobody can answer.'
          : next === 'start'
            ? 'People vote for a restaurant, then order from the best two.'
            : 'Each part ends by itself when its time is up.'}
      </p>
      {error !== null && (
        <div className="mt-4">
          <ErrorMessage>{toUserMessage(error)}</ErrorMessage>
        </div>
      )}
      <div className="mt-3 flex flex-wrap items-center gap-x-7 gap-y-2">
        {/* Outlined only when there is nothing to vote on: a page has one such button. */}
        <Button
          variant={next === 'start' ? 'primary' : 'text'}
          disabled={busy}
          onClick={() => setAsking(next)}
        >
          {ACTION_WORDS[next]}
        </Button>
        {poll && (
          <Button
            variant="text"
            disabled={busy}
            onClick={() => void run(() => setDinnerHidden(!poll.hidden))}
          >
            {poll.hidden ? 'Show to players' : 'Hide from players'}
          </Button>
        )}
      </div>
      {asking && (
        <Question
          title={QUESTIONS[asking].title}
          confirm={QUESTIONS[asking].yes}
          onConfirm={() => {
            setAsking(null)
            void run(() => dinnerPollAction(asking))
          }}
          onCancel={() => setAsking(null)}
        >
          {QUESTIONS[asking].text}
        </Question>
      )}
    </Section>
  )
}
