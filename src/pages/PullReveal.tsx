import { useEffect, useState } from 'react'
import { counted } from '../achievements/words'
import type { Pull, PullOutcome, RarityProgress } from '../api/types'
import { Button, FullScreen, ItemImage, Popup, PullCapsule, RarityLabel } from '../components/ui'
import { recapOf, STAGE_MS, stagesOf, type RarityRecap } from '../gacha/pulls'
import { formatCoins } from '../lib/coins'

/** How long a result stays before the next pull starts by itself. A duplicate is less interesting. */
const RESULT_MS = { NEW_ITEM: 2900, CREATION: 2900, DUPLICATE: 1700 }

const RECAP_IMAGES = 20

/**
 * What a player pulled (DESIGN.md, Pulling): one by one, then a recap of all of them. Everything is already stored, so
 * skipping or closing loses nothing.
 */
export function PullReveal({
  outcome,
  currencyName,
  onClose,
}: {
  outcome: PullOutcome
  currencyName: string
  onClose: () => void
}) {
  const { pulls, gacha } = outcome
  const [recapping, setRecapping] = useState(false)
  if (recapping) {
    return (
      <Recap
        count={pulls.length}
        recaps={recapOf(pulls, gacha.rarities)}
        currencyName={currencyName}
        onClose={onClose}
      />
    )
  }
  return (
    <OneByOne
      pulls={pulls}
      rarities={gacha.rarities}
      currencyName={currencyName}
      onDone={pulls.length === 1 ? onClose : () => setRecapping(true)}
    />
  )
}

function OneByOne({
  pulls,
  rarities,
  currencyName,
  onDone,
}: {
  pulls: Pull[]
  rarities: RarityProgress[]
  currencyName: string
  onDone: () => void
}) {
  // Without motion there is no build-up, and nothing moves on by itself.
  const [still] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  // `stage` counts the stages of the build-up that have played; at the last one, the result shows.
  const [{ index, stage }, setPlace] = useState({ index: 0, stage: 0 })
  const current = pulls[index]
  const rarity = rarities.find((candidate) => candidate.id === current.rarityId)
  const stages = still || !rarity ? 0 : stagesOf(rarity.pullChance)
  const shown = stage >= stages
  const last = index === pulls.length - 1

  useEffect(() => {
    if (shown && (last || still)) return
    const timer = setTimeout(
      () => setPlace(shown ? { index: index + 1, stage: 0 } : { index, stage: stage + 1 }),
      shown ? RESULT_MS[current.kind] : STAGE_MS[stage],
    )
    return () => clearTimeout(timer)
  }, [current, index, last, shown, stage, still])

  // The image is there when the build-up ends.
  useEffect(() => {
    if (current.item) new Image().src = current.item.imageUrl
  }, [current])

  function handleNext() {
    if (!shown) setPlace({ index, stage: stages })
    else if (last) onDone()
    else setPlace({ index: index + 1, stage: 0 })
  }

  return (
    <FullScreen
      label="Your pulls"
      onClose={onDone}
      top={
        pulls.length > 1 && (
          <>
            <span className="timer text-sm text-fg-subtle">
              {(index + 1).toLocaleString()} of {pulls.length.toLocaleString()}
            </span>
            {!(shown && last) && (
              <Button variant="text" onClick={onDone}>
                Skip all
              </Button>
            )}
          </>
        )
      }
      bottom={
        // The button people tap again and again keeps the focus, not "Skip all" before it.
        <Button data-autofocus onClick={handleNext}>
          {!shown ? 'Show it' : !last ? 'Next' : pulls.length === 1 ? 'Done' : 'See the recap'}
        </Button>
      }
    >
      {rarity && (
        <div
          key={index}
          role={shown ? 'status' : undefined}
          className="flex w-full flex-col items-center text-center"
        >
          <div className="aspect-square w-[min(260px,45dvh)]">
            {!still && <PullCapsule stage={stage + 1} stages={stages} open={shown} rarity={rarity} />}
            {shown && (
              <div className="pull-image">
                <ItemImage rarity={rarity} src={current.item?.imageUrl ?? null} placeholder="?" />
              </div>
            )}
          </div>
          {/* As high as its words with a short name, so the capsule already is where the image will be. */}
          <div className="min-h-[122px] w-full">
            {shown && <ResultWords pull={current} rarity={rarity} currencyName={currencyName} />}
          </div>
        </div>
      )}
    </FullScreen>
  )
}

function ResultWords({
  pull,
  rarity,
  currencyName,
}: {
  pull: Pull
  rarity: RarityProgress
  currencyName: string
}) {
  return (
    <div className="pull-words flex flex-col items-center">
      <div className="mt-[30px] flex max-w-full items-center gap-2 text-sm text-fg-muted">
        <RarityLabel rarity={rarity} />
        {pull.kind === 'NEW_ITEM' && 'New!'}
        {pull.kind === 'DUPLICATE' && `Sold for ${formatCoins(pull.coins)} ${currencyName}`}
      </div>
      <h2 className="mt-1 max-w-full text-3xl leading-tight tracking-[-0.03em] wrap-break-word">
        {pull.item?.name ?? 'A creation'}
      </h2>
      <p className="mt-1 text-[13px] text-fg-subtle">
        {pull.kind === 'CREATION'
          ? `You may add a new ${rarity.name} item to the gacha, now or later.`
          : pull.item?.author && `Created by ${pull.item.author}`}
      </p>
    </div>
  )
}

function Recap({
  count,
  recaps,
  currencyName,
  onClose,
}: {
  count: number
  recaps: RarityRecap[]
  currencyName: string
  onClose: () => void
}) {
  const newItems = recaps.flatMap(({ rarity, newItems: items }) => items.map((item) => ({ item, rarity })))
  const duplicates = recaps.reduce((sum, recap) => sum + recap.duplicates, 0)
  const coins = recaps.reduce((sum, recap) => sum + recap.coins, 0)
  return (
    <Popup title={`You pulled ${count.toLocaleString()}`} onClose={onClose}>
      {newItems.length > 0 && (
        <ul
          aria-label="New items"
          className={`mt-6 grid gap-2.5 ${newItems.length > 6 ? 'grid-cols-4' : 'grid-cols-3'}`}
        >
          {newItems.slice(0, RECAP_IMAGES).map(({ item, rarity }) => (
            <li key={item.id} title={item.name}>
              <ItemImage rarity={rarity} src={item.imageUrl} alt={item.name} />
            </li>
          ))}
        </ul>
      )}
      {newItems.length > RECAP_IMAGES && (
        <p className="mt-3 text-[13px] text-fg-subtle">
          And {(newItems.length - RECAP_IMAGES).toLocaleString()} more, in My items.
        </p>
      )}
      <ul aria-label="Per rarity" className="mt-6 flex flex-col gap-3">
        {recaps.map(({ rarity, ...recap }) => (
          <li key={rarity.id} className="flex items-center justify-between gap-3">
            <RarityLabel rarity={rarity} />
            <span className="shrink-0 text-right text-sm text-fg-subtle">
              {[
                recap.newItems.length > 0 && `${recap.newItems.length} new`,
                recap.creations > 0 && counted(recap.creations, 'creation', 'creations'),
                recap.duplicates > 0 && counted(recap.duplicates, 'duplicate', 'duplicates'),
              ]
                .filter(Boolean)
                .join(', ')}
            </span>
          </li>
        ))}
      </ul>
      {duplicates > 0 && (
        <p className="mt-5 text-[13px] text-fg-subtle">
          {counted(duplicates, 'duplicate', 'duplicates')} sold for {formatCoins(coins)} {currencyName}.
        </p>
      )}
    </Popup>
  )
}
