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

/** On top of every page: what the player just unlocked, until they close it (DESIGN.md, Achievements). */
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
          ? 'You unlocked an achievement'
          : `You unlocked ${unseen.length.toLocaleString()} achievements`
      }
      closing={closing}
      onClose={() => void handleClose(newestId)}
    >
      <ul className="flex flex-col gap-2">
        {unseen.slice(0, NAMED).map((unlock) => (
          <li key={unlock.unlockId} className="flex items-baseline justify-between gap-3">
            <span className="min-w-0 break-words">
              <span className="block text-[15px] font-semibold text-fg">{unlock.name}</span>
              <span className="block text-[13px] text-fg-muted">{reachedWords(unlock)}</span>
            </span>
            <span className="text-[13px] font-semibold whitespace-nowrap text-secondary-ink">
              +{unlock.reward.toLocaleString()} {currencyName}
            </span>
          </li>
        ))}
      </ul>
      {rest > 0 && (
        <Link to="/achievements" className="text-[13px] font-semibold text-secondary-ink hover:underline">
          And {counted(rest, 'more', 'more')}: see your achievements
        </Link>
      )}
      {error !== null && <ErrorMessage>{toUserMessage(error)}</ErrorMessage>}
    </Notice>
  )
}
