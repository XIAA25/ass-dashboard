import { useState } from 'react'
import { dinnerPollAction, setDinnerHidden, type DinnerPollAction } from '../api/dinner'
import { toUserMessage } from '../api/errors'
import type { DinnerPoll } from '../api/types'
import { Button, Section, ErrorMessage, Sheet } from '../components/ui'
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

/** The admin runs the poll from here. */
export function AdminPollCard({ poll }: { poll: DinnerPoll | null }) {
  // Asked first: starting sends messages, and an ended phase cannot be opened again.
  const [asking, setAsking] = useState<DinnerPollAction | null>(null)
  const { run, busy, error } = useDinnerAction()
  const next: DinnerPollAction =
    poll?.phase === 'VOTING' ? 'close-voting' : poll?.phase === 'ORDERING' ? 'close-ordering' : 'start'

  return (
    <Section className="flex flex-col gap-3">
      <div className="flex flex-col gap-1">
        <h2 className="text-lg font-medium">Run the poll</h2>
        <p className="text-[13px] text-fg-muted">
          {poll?.hidden
            ? 'Hidden: players don’t see this poll and nobody can answer.'
            : next === 'start'
              ? 'People vote for a restaurant, then order from the best two.'
              : 'Each part ends by itself when its time is up.'}
        </p>
      </div>
      {error !== null && <ErrorMessage>{toUserMessage(error)}</ErrorMessage>}
      <div className="flex flex-wrap gap-x-6">
        {next === 'start' ? (
          <Button disabled={busy} onClick={() => setAsking('start')}>
            Start a dinner poll
          </Button>
        ) : (
          <Button variant="secondary" disabled={busy} onClick={() => setAsking(next)}>
            {next === 'close-voting' ? 'End voting now' : 'End ordering now'}
          </Button>
        )}
        {poll && (
          <Button
            variant="ghost"
            disabled={busy}
            onClick={() => void run(() => setDinnerHidden(!poll.hidden))}
          >
            {poll.hidden ? 'Show to players' : 'Hide from players'}
          </Button>
        )}
      </div>
      {asking && (
        <Sheet
          title={QUESTIONS[asking].title}
          onClose={() => setAsking(null)}
          footer={
            <>
              <Button
                size="lg"
                onClick={() => {
                  setAsking(null)
                  void run(() => dinnerPollAction(asking))
                }}
              >
                {QUESTIONS[asking].yes}
              </Button>
              <Button variant="ghost" onClick={() => setAsking(null)}>
                Cancel
              </Button>
            </>
          }
        >
          <p className="pb-2 text-[15px] text-fg-muted">{QUESTIONS[asking].text}</p>
        </Sheet>
      )}
    </Section>
  )
}
