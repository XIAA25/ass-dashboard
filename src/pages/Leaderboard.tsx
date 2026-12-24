import { useState } from 'react'
import { counted } from '../achievements/words'
import { useLeaderboard, type LeaderboardKind } from '../api/achievements'
import { toUserMessage } from '../api/errors'
import type { LeaderboardEntry } from '../api/types'
import { ErrorMessage, Spinner, TabLinks } from '../components/ui'
import { ProfilePopup } from './ProfilePopup'

const KINDS: LeaderboardKind[] = ['achievements', 'prestiges', 'items']

const WORDS: Record<LeaderboardKind, { tab: string; one: string; many: string; empty: string }> = {
  achievements: {
    tab: 'Achievements',
    one: 'achievement',
    many: 'achievements',
    empty: 'Nobody has a permanent achievement yet.',
  },
  prestiges: { tab: 'Prestiges', one: 'prestige', many: 'prestiges', empty: 'Nobody has prestiged yet.' },
  items: { tab: 'Items', one: 'item', many: 'items', empty: 'Nobody has an item yet.' },
}

/** Who has the most permanent achievements, prestiges or items (DESIGN.md); a name opens what that player has. */
export function Leaderboard({ by, myId }: { by: string | null; myId: number | undefined }) {
  const kind = KINDS.find((one) => one === by) ?? 'achievements'
  return (
    <div className="-mt-6">
      <TabLinks
        label="Leaderboards"
        tabs={KINDS.map((one) => ({
          to: `/achievements?tab=leaderboard&by=${one}`,
          label: WORDS[one].tab,
          current: one === kind,
        }))}
      />
      <div className="mt-8 sm:mt-10">
        <Ranking key={kind} kind={kind} myId={myId} />
      </div>
    </div>
  )
}

function Ranking({ kind, myId }: { kind: LeaderboardKind; myId: number | undefined }) {
  const leaderboard = useLeaderboard(kind)
  const [opened, setOpened] = useState<LeaderboardEntry | null>(null)
  const words = WORDS[kind]

  if (leaderboard.isPending) return <Spinner />
  if (leaderboard.isError) return <ErrorMessage>{toUserMessage(leaderboard.error)}</ErrorMessage>
  if (leaderboard.data.length === 0) return <p className="text-[15px] text-fg-subtle">{words.empty}</p>

  const label = (entry: LeaderboardEntry) =>
    `${entry.rank}, ${nameOf(entry, myId)}, ${counted(entry.score, words.one, words.many)}`
  return (
    <>
      {/* One list, so it reads as one ranking: the first three beside each other, the others under them. */}
      <ol aria-label="Leaderboard" className="grid grid-cols-3">
        {leaderboard.data.map((entry, index) => (
          <li key={entry.userId} className={index < 3 ? 'min-w-0 pr-3 pb-8 sm:pb-10' : 'col-span-3'}>
            <button
              type="button"
              aria-label={label(entry)}
              onClick={() => setOpened(entry)}
              className={
                index < 3
                  ? 'flex max-w-full flex-col items-start rounded-lg text-left'
                  : '-mx-2 flex min-h-11 max-w-[calc(100%+16px)] items-center gap-2 rounded-lg px-2 text-left text-[15px] transition-colors hover:bg-surface-2'
              }
            >
              {index < 3 ? (
                <>
                  <Figure value={entry.score} />
                  <span className="mt-3 flex max-w-full gap-2 text-[15px]">
                    <span className="text-fg-subtle">{entry.rank}</span>
                    <Name entry={entry} myId={myId} />
                  </span>
                </>
              ) : (
                <>
                  <span className="min-w-4 shrink-0 text-fg-subtle tabular-nums">{entry.rank}</span>
                  <Name entry={entry} myId={myId} />
                  <span className="shrink-0 text-sm text-fg-subtle">{entry.score.toLocaleString()}</span>
                </>
              )}
            </button>
          </li>
        ))}
      </ol>
      {kind === 'achievements' && (
        <p className="mt-6 text-[13px] text-fg-subtle">Only permanent achievements count.</p>
      )}
      {opened && (
        <ProfilePopup
          userId={opened.userId}
          username={opened.username}
          startOnItems={kind === 'items'}
          onClose={() => setOpened(null)}
        />
      )}
    </>
  )
}

function nameOf(entry: LeaderboardEntry, myId: number | undefined): string {
  return entry.userId === myId ? 'You' : entry.username
}

function Name({ entry, myId }: { entry: LeaderboardEntry; myId: number | undefined }) {
  return (
    <span className={`truncate ${entry.userId === myId ? 'font-medium' : ''}`}>{nameOf(entry, myId)}</span>
  )
}

/** The number as a figure, smaller when it has too many digits for a third of a phone. */
function Figure({ value }: { value: number }) {
  const size = value < 1000 ? 'text-[60px] sm:text-[72px]' : 'text-[32px] sm:text-[56px]'
  return (
    <span
      className={`flex h-[60px] items-end leading-none tracking-[-0.05em] tabular-nums sm:h-[72px] ${size}`}
    >
      {value.toLocaleString()}
    </span>
  )
}
