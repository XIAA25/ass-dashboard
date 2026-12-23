import { useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { achievementKeys } from '../api/achievements'
import { useBranding } from '../api/branding'
import { toUserMessage } from '../api/errors'
import { gachaKeys, markGiftsSeen, useUnseenGifts } from '../api/gacha'
import { ErrorMessage, Notice } from '../components/ui'
import { DEFAULT_BRANDING } from '../theme/branding'
import { addedUp, giftWords } from './gifts'

/** On top of every page: what the admin gave the player, until they close it (DESIGN.md, Gacha). */
export function GiftNotice({ metaGameOptIn }: { metaGameOptIn: boolean }) {
  const queryClient = useQueryClient()
  const { currencyName } = useBranding().data ?? DEFAULT_BRANDING
  const unseen = useUnseenGifts(metaGameOptIn).data ?? []
  const newestId = unseen.at(0)?.id
  const [closing, setClosing] = useState(false)
  const [error, setError] = useState<unknown>(null)

  // An open page would otherwise still show what the player had before this gift.
  useEffect(() => {
    if (newestId === undefined) return
    void queryClient.invalidateQueries({ queryKey: gachaKeys.mine })
    void queryClient.invalidateQueries({ queryKey: achievementKeys.mine })
  }, [newestId, queryClient])

  // Switching the meta-game off leaves the last answer in the cache.
  if (!metaGameOptIn || newestId === undefined) return null

  async function handleClose(lastGiftId: number) {
    setClosing(true)
    setError(null)
    try {
      await markGiftsSeen(lastGiftId)
      await queryClient.invalidateQueries({ queryKey: gachaKeys.unseenGifts })
    } catch (failure) {
      setError(failure)
    } finally {
      setClosing(false)
    }
  }

  const gifts = addedUp(unseen).map((gift) => giftWords(gift, currencyName))
  return (
    <Notice
      title={gifts.length === 1 ? `You got ${gifts[0]}` : 'You got gifts'}
      closing={closing}
      onClose={() => void handleClose(newestId)}
    >
      {gifts.length > 1 && (
        <ul className="flex flex-col gap-1 text-[15px] font-semibold text-fg">
          {gifts.map((gift) => (
            <li key={gift} className="break-words">
              {gift}
            </li>
          ))}
        </ul>
      )}
      <p className="text-[13px] text-fg-muted">
        From the admin.{' '}
        <Link to="/gacha" className="font-semibold text-secondary-ink hover:underline">
          Go to the gacha
        </Link>
      </p>
      {error !== null && <ErrorMessage>{toUserMessage(error)}</ErrorMessage>}
    </Notice>
  )
}
