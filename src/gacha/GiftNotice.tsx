import { useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { achievementKeys } from '../api/achievements'
import { useBranding } from '../api/branding'
import { toUserMessage } from '../api/errors'
import { gachaKeys, markGiftsSeen, useUnseenGifts } from '../api/gacha'
import { ErrorMessage, Notice, Popup } from '../components/ui'
import type { Gift } from '../api/types'
import { DEFAULT_BRANDING } from '../theme/branding'
import { addedUp, giftWords } from './gifts'

/** On top of every page: what the admin gave the player, until they open or close it (DESIGN.md, Notices). */
export function GiftNotice({ metaGameOptIn }: { metaGameOptIn: boolean }) {
  const queryClient = useQueryClient()
  const { currencyName } = useBranding().data ?? DEFAULT_BRANDING
  const unseen = useUnseenGifts(metaGameOptIn).data ?? []
  const newestId = unseen.at(0)?.id
  const [closing, setClosing] = useState(false)
  const [error, setError] = useState<unknown>(null)
  // Its own copy: opening it marks them as seen, which empties `unseen`.
  const [opened, setOpened] = useState<Gift[] | null>(null)

  // An open page would otherwise still show what the player had before this gift.
  useEffect(() => {
    if (newestId === undefined) return
    void queryClient.invalidateQueries({ queryKey: gachaKeys.mine })
    void queryClient.invalidateQueries({ queryKey: achievementKeys.mine })
  }, [newestId, queryClient])

  // Switching the meta-game off leaves the last answer in the cache.
  if (!metaGameOptIn) return null

  async function markSeen(lastGiftId: number) {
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

  const wordsOf = (gifts: Gift[]) => addedUp(gifts).map((gift) => giftWords(gift, currencyName))
  const titleOf = (gifts: Gift[]) => {
    const [first, ...others] = wordsOf(gifts)
    return others.length === 0 ? `You got ${first}` : 'You got gifts'
  }

  return (
    <>
      {newestId !== undefined && (
        <Notice
          title={titleOf(unseen)}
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
        <Popup title={titleOf(opened)} detail="From the admin" onClose={() => setOpened(null)}>
          {/* One kind alone is named in the title. */}
          {wordsOf(opened).length > 1 && (
            <ul className="mt-4 flex flex-col text-[15px]">
              {wordsOf(opened).map((gift) => (
                <li key={gift} className="py-2 wrap-break-word">
                  {gift}
                </li>
              ))}
            </ul>
          )}
          <Link
            to="/gacha"
            onClick={() => setOpened(null)}
            className="mt-2 inline-flex h-11 items-center text-sm text-fg-subtle underline underline-offset-3 hover:text-fg"
          >
            Go to the gacha
          </Link>
        </Popup>
      )}
    </>
  )
}
