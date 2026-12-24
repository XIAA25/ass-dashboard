import { useEffect, useState } from 'react'
import { counted } from '../achievements/words'
import type { Pull, PullOutcome, RarityProgress } from '../api/types'
import { Button, PullBuildUp, RarityFrame, RarityLabel, Sheet } from '../components/ui'
import { recapOf, STAGE_MS, stagesOf, type RarityRecap } from '../gacha/pulls'
import { formatCoins } from '../lib/coins'

/** How long a result stays before the next pull starts by itself. A duplicate is less interesting. */
const RESULT_MS = { NEW_ITEM: 2500, CREATION: 2500, DUPLICATE: 1300 }

const RECAP_IMAGES = 20

/**
 * What a player pulled (DESIGN.md, Pulling): one by one, then a recap of all of them. Everything is already stored, so
 * skipping or closing loses nothing.
 */
export function PullSheet({
  outcome,
  currencyName,
  onClose,
}: {
  outcome: PullOutcome
  currencyName: string
  onClose: () => void
}) {
  const { pulls, gacha } = outcome
  const [skipped, setSkipped] = useState(false)
  if (skipped) {
    return (
      <RecapSheet recaps={recapOf(pulls, gacha.rarities)} currencyName={currencyName} onClose={onClose} />
    )
  }
  return (
    <RevealSheet
      pulls={pulls}
      rarities={gacha.rarities}
      currencyName={currencyName}
      onDone={pulls.length === 1 ? onClose : () => setSkipped(true)}
    />
  )
}

function RevealSheet({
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
    <Sheet
      title={pulls.length === 1 ? 'Your pull' : `Pull ${index + 1} of ${pulls.length.toLocaleString()}`}
      label="Your pulls"
      onClose={onDone}
      footer={
        <>
          <Button size="lg" onClick={handleNext}>
            {!shown ? 'Show it' : !last ? 'Next' : pulls.length === 1 ? 'Done' : 'See the recap'}
          </Button>
          {pulls.length > 1 && !(shown && last) && (
            <Button variant="ghost" size="lg" onClick={onDone}>
              Skip all
            </Button>
          )}
        </>
      }
    >
      <div className="flex min-h-80 flex-col items-center justify-center">
        {shown ? (
          rarity && <Result key={index} pull={current} rarity={rarity} currencyName={currencyName} />
        ) : (
          <PullBuildUp key={index} stage={stage + 1} />
        )}
      </div>
    </Sheet>
  )
}

function Result({
  pull,
  rarity,
  currencyName,
}: {
  pull: Pull
  rarity: RarityProgress
  currencyName: string
}) {
  return (
    <div role="status" className="pull-result flex w-full flex-col items-center gap-3 text-center">
      <div className="w-44">
        <RarityFrame rarity={rarity}>
          {pull.item ? (
            <img src={pull.item.imageUrl} alt="" className="size-full object-cover" />
          ) : (
            <span className="font-display text-5xl font-bold text-fg-subtle">?</span>
          )}
        </RarityFrame>
      </div>
      <RarityLabel rarity={rarity} />
      <p className="max-w-full text-lg leading-tight font-semibold break-words">
        {pull.item?.name ?? 'A creation'}
      </p>
      <p className="line-clamp-3 text-[13px] text-fg-muted">
        {pull.kind === 'CREATION' && `You may add a new ${rarity.name} item to the gacha, now or later.`}
        {pull.kind === 'NEW_ITEM' && pull.item?.description}
        {pull.kind === 'DUPLICATE' &&
          `You already have it: sold for ${formatCoins(pull.coins)} ${currencyName}.`}
      </p>
      {pull.item?.author && <p className="text-[13px] text-fg-subtle">Created by {pull.item.author}</p>}
      {pull.kind === 'NEW_ITEM' && <p className="text-[13px] font-semibold text-secondary-ink">New!</p>}
    </div>
  )
}

function RecapSheet({
  recaps,
  currencyName,
  onClose,
}: {
  recaps: RarityRecap[]
  currencyName: string
  onClose: () => void
}) {
  const sum = (value: (recap: RarityRecap) => number) =>
    recaps.reduce((total, recap) => total + value(recap), 0)
  const duplicates = sum((recap) => recap.duplicates)
  const newItems = recaps.flatMap(({ rarity, newItems: items }) => items.map((item) => ({ item, rarity })))
  return (
    <Sheet
      title="What you got"
      subtitle={`${counted(newItems.length, 'new item', 'new items')} · ${counted(
        sum((recap) => recap.creations),
        'creation',
        'creations',
      )}`}
      label="What you got"
      onClose={onClose}
      footer={
        <Button size="lg" onClick={onClose}>
          Done
        </Button>
      }
    >
      <div className="flex flex-col gap-4">
        <ul aria-label="Per rarity" className="flex flex-col divide-y divide-border">
          {recaps.map(({ rarity, ...recap }) => (
            <li key={rarity.id} className="flex items-center justify-between gap-3 py-2.5">
              <RarityLabel rarity={rarity} />
              <span className="shrink-0 text-right text-[13px] text-fg-muted">
                {[
                  recap.newItems.length > 0 && `${recap.newItems.length} new`,
                  recap.creations > 0 && counted(recap.creations, 'creation', 'creations'),
                  recap.duplicates > 0 && counted(recap.duplicates, 'duplicate', 'duplicates'),
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </span>
            </li>
          ))}
        </ul>
        {newItems.length > 0 && (
          <ul aria-label="New items" className="grid grid-cols-4 gap-3">
            {newItems.slice(0, RECAP_IMAGES).map(({ item, rarity }) => (
              <li key={item.id} className="flex min-w-0 flex-col gap-1">
                <RarityFrame rarity={rarity}>
                  <img src={item.imageUrl} alt="" loading="lazy" className="size-full object-cover" />
                </RarityFrame>
                <span className="truncate text-xs text-fg-muted">{item.name}</span>
              </li>
            ))}
          </ul>
        )}
        {newItems.length > RECAP_IMAGES && (
          <p className="text-[13px] text-fg-muted">
            And {(newItems.length - RECAP_IMAGES).toLocaleString()} more, in My items.
          </p>
        )}
        {duplicates > 0 && (
          <p className="text-[13px] text-fg-muted">
            {counted(duplicates, 'duplicate', 'duplicates')} sold for{' '}
            {formatCoins(sum((recap) => recap.coins))} {currencyName}.
          </p>
        )}
      </div>
    </Sheet>
  )
}
