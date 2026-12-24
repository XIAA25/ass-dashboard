import { useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { achievementKeys, markUnlocksSeen, useUnseenUnlocks } from '../api/achievements'
import { useBranding } from '../api/branding'
import { toUserMessage } from '../api/errors'
import { ErrorMessage, Notice } from '../components/ui'
import { DEFAULT_BRANDING } from '../theme/branding'
import { counted, reachedWords } from './words'

const NAMED = 3

/** On top of every page: what the player just unlocked, until they close it (DESIGN.md, Notices). */
export function UnlockNotice({ metaGameOptIn }: { metaGameOptIn: boolean }) {
  const queryClient = useQueryClient()
  const { currencyName } = useBranding().data ?? DEFAULT_BRANDING
  const unseen = useUnseenUnlocks(metaGameOptIn).data ?? []
  const newestId = unseen.at(0)?.unlockId
  const [closing, setClosing] = useState(false)
  const [error, setError] = useState<unknown>(null)

  // The balance and the list on the achievements page would otherwise still be from before this unlock.
  useEffect(() => {
    if (newestId !== undefined) void queryClient.invalidateQueries({ queryKey: achievementKeys.mine })
  }, [newestId, queryClient])

  // Switching the meta-game off leaves the last answer in the cache.
  if (!metaGameOptIn || newestId === undefined) return null

  async function handleClose(lastUnlockId: number) {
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

  const rest = unseen.length - NAMED
  return (
    <Notice
      title={
        unseen.length === 1
          ? `You unlocked ${unseen[0]?.name}`
          : `You unlocked ${unseen.length.toLocaleString()} achievements`
      }
      closing={closing}
      onClose={() => void handleClose(newestId)}
    >
      <ul className="flex flex-col gap-2">
        {unseen.slice(0, NAMED).map((unlock) => (
          <li key={unlock.unlockId} className="flex items-baseline justify-between gap-3">
            <span className="min-w-0 break-words">
              {/* One alone is named in the title. */}
              {unseen.length > 1 && <span className="block text-[15px]">{unlock.name}</span>}
              <span className="block text-[13px] text-fg-muted">{reachedWords(unlock)}</span>
            </span>
            <span className="text-sm whitespace-nowrap">
              +{unlock.reward.toLocaleString()} {currencyName}
            </span>
          </li>
        ))}
      </ul>
      {rest > 0 && (
        <Link to="/achievements" className="self-start text-[13px] text-fg underline underline-offset-3">
          And {counted(rest, 'more', 'more')}: see your achievements
        </Link>
      )}
      {error !== null && <ErrorMessage>{toUserMessage(error)}</ErrorMessage>}
    </Notice>
  )
}
