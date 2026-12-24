import { useState } from 'react'
import { counted } from '../achievements/words'
import { useLeaderboard, type LeaderboardKind } from '../api/achievements'
import { toUserMessage } from '../api/errors'
import type { LeaderboardEntry } from '../api/types'
import { Avatar, Section, ErrorMessage, Spinner, TabLinks } from '../components/ui'
import { ProfileSheet } from './ProfileSheet'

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

/** Who has the most permanent achievements, prestiges or items (DESIGN.md); a row opens what that player has. */
export function Leaderboard({ by, myId }: { by: string | null; myId: number | undefined }) {
  const kind = KINDS.find((one) => one === by) ?? 'achievements'
  return (
    <>
      <TabLinks
        label="Leaderboards"
        tabs={KINDS.map((one) => ({
          to: `/achievements?tab=leaderboard&by=${one}`,
          label: WORDS[one].tab,
          current: one === kind,
        }))}
      />
      <Ranking key={kind} kind={kind} myId={myId} />
    </>
  )
}

function Ranking({ kind, myId }: { kind: LeaderboardKind; myId: number | undefined }) {
  const leaderboard = useLeaderboard(kind)
  const [opened, setOpened] = useState<LeaderboardEntry | null>(null)
  const words = WORDS[kind]

  if (leaderboard.isPending) return <Spinner />
  if (leaderboard.isError) return <ErrorMessage>{toUserMessage(leaderboard.error)}</ErrorMessage>
  if (leaderboard.data.length === 0) {
    return (
      <Section>
        <p className="text-[15px] text-fg-subtle">{words.empty}</p>
      </Section>
    )
  }
  return (
    <>
      <p className="text-[13px] text-fg-subtle">
        {kind === 'achievements' && 'Only permanent achievements count. '}
        With the same number, whoever got there first is higher.
      </p>
      <Section>
        <ol aria-label="Leaderboard" className="-my-2 flex flex-col divide-y divide-border">
          {leaderboard.data.map((entry) => (
            <li key={entry.userId} className="py-1">
              <button
                type="button"
                onClick={() => setOpened(entry)}
                className="flex min-h-14 w-full items-center gap-3 rounded-lg px-2 text-left transition-colors hover:bg-surface-2"
              >
                <span className="w-8 shrink-0 text-right text-[15px] font-medium text-fg-muted tabular-nums">
                  {entry.rank}
                </span>
                <Avatar name={entry.username} me={entry.userId === myId} />
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate text-[15px] font-medium text-fg">
                    {entry.username}
                    {entry.userId === myId && ' (you)'}
                  </span>
                  <span className="text-[13px] text-fg-subtle">
                    {counted(entry.score, words.one, words.many)}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ol>
      </Section>
      {opened && (
        <ProfileSheet
          userId={opened.userId}
          username={opened.username}
          startOnItems={kind === 'items'}
          onClose={() => setOpened(null)}
        />
      )}
    </>
  )
}
