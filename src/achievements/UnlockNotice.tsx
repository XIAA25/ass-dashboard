import { useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { achievementKeys, markUnlocksSeen, useUnseenUnlocks } from '../api/achievements'
import { useBranding } from '../api/branding'
import { toUserMessage } from '../api/errors'
import { ErrorMessage, Notice, Popup } from '../components/ui'
import type { UnseenUnlock } from '../api/types'
import { DEFAULT_BRANDING } from '../theme/branding'
import { reachedWords } from './words'

/** On top of every page: what the player just unlocked, until they open or close it (DESIGN.md, Notices). */
export function UnlockNotice({ metaGameOptIn }: { metaGameOptIn: boolean }) {
  const queryClient = useQueryClient()
  const { currencyName } = useBranding().data ?? DEFAULT_BRANDING
  const unseen = useUnseenUnlocks(metaGameOptIn).data ?? []
  const newestId = unseen.at(0)?.unlockId
  const [closing, setClosing] = useState(false)
  const [error, setError] = useState<unknown>(null)
  // Its own copy: opening it marks them as seen, which empties `unseen`.
  const [opened, setOpened] = useState<UnseenUnlock[] | null>(null)

  // The balance and the list on the achievements page would otherwise still be from before this unlock.
  useEffect(() => {
    if (newestId !== undefined) void queryClient.invalidateQueries({ queryKey: achievementKeys.mine })
  }, [newestId, queryClient])

  // Switching the meta-game off leaves the last answer in the cache.
  if (!metaGameOptIn) return null

  async function markSeen(lastUnlockId: number) {
    setClosing(true)
    setError(null)
    try {
      await markUnlocksSeen(lastUnlockId)
      await queryClient.invalidateQueries({ queryKey: achievementKeys.unseen })
    } catch (failure) {
      setError(failure)
    } finally {
      setClosing(false)
    }
  }

  const paid = (unlocks: UnseenUnlock[]) =>
    `${unlocks.reduce((sum, { reward }) => sum + reward, 0).toLocaleString()} ${currencyName}`

  return (
    <>
      {newestId !== undefined && (
        <Notice
          title={titleOf(unseen)}
          detail={`+${paid(unseen)}`}
          closing={closing}
          onOpen={() => {
            setOpened(unseen)
            void markSeen(newestId)
          }}
          onClose={() => void markSeen(newestId)}
        />
      )}
      {newestId !== undefined && error !== null && <ErrorMessage>{toUserMessage(error)}</ErrorMessage>}
      {opened && (
        <Popup
          title={titleOf(opened)}
          detail={opened.length > 1 ? `${paid(opened)} together` : undefined}
          onClose={() => setOpened(null)}
        >
          <ul className="mt-4 flex flex-col">
            {opened.map((unlock) => (
              <li key={unlock.unlockId} className="flex items-center justify-between gap-3.5 py-2">
                <span className="min-w-0 wrap-break-word">
                  {/* One alone is named in the title. */}
                  {opened.length > 1 && <span className="block text-[15px]">{unlock.name}</span>}
                  <span className="block text-[13px] text-fg-subtle">{reachedWords(unlock)}</span>
                </span>
                <span className="text-sm whitespace-nowrap text-fg-subtle">+{paid([unlock])}</span>
              </li>
            ))}
          </ul>
          <Link
            to="/achievements"
            onClick={() => setOpened(null)}
            className="mt-2 inline-flex h-11 items-center text-sm text-fg-subtle underline underline-offset-3 hover:text-fg"
          >
            See your achievements
          </Link>
        </Popup>
      )}
    </>
  )
}

function titleOf(unlocks: UnseenUnlock[]): string {
  return unlocks.length === 1
    ? `You unlocked ${unlocks[0]?.name}`
    : `You unlocked ${unlocks.length.toLocaleString()} achievements`
}
