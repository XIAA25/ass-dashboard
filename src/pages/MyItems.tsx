import { useState } from 'react'
import { counted } from '../achievements/words'
import { toUserMessage } from '../api/errors'
import { useMyItems } from '../api/gacha'
import type { OwnedItem, RarityProgress } from '../api/types'
import { ErrorMessage, ItemImage, Popup, RarityLabel, SearchField, SortMenu, Spinner } from '../components/ui'
import { COLLECTION_SORT_WORDS, searchItems, sortItems, type CollectionSort } from '../gacha/collection'
import { imageSize, ItemGrid, RaritySection, RaritySections } from './ItemGrid'

const SORTS = (Object.keys(COLLECTION_SORT_WORDS) as CollectionSort[]).map((value) => ({
  value,
  label: COLLECTION_SORT_WORDS[value],
}))

/** The player's collection (DESIGN.md, My items): per rarity when sorted by it, otherwise one grid. */
export function MyItems({ rarities }: { rarities: RarityProgress[] }) {
  const items = useMyItems()
  const [search, setSearch] = useState('')
  const [sort, setSort] = useState<CollectionSort>('rarest')
  const [openId, setOpenId] = useState<number | null>(null)

  if (items.isPending) return <Spinner />
  if (items.isError) return <ErrorMessage>{toUserMessage(items.error)}</ErrorMessage>

  const rarityOf = (item: OwnedItem) => rarities.find((rarity) => rarity.id === item.rarityId)
  const shown = sortItems(searchItems(items.data, search), sort, rarities)
  // From the rarest: that order decides how large the images are, whatever the sorting.
  const groups = [...rarities]
    .reverse()
    .map((rarity) => ({ rarity, items: shown.filter((item) => item.rarityId === rarity.id) }))
    .filter((group) => group.items.length > 0)
    .map((group, place) => ({ ...group, size: imageSize(place) }))
  const missing = rarities.filter((rarity) => rarity.owned === 0).length
  const open = items.data.find((item) => item.id === openId)

  return (
    <div>
      <div className="-mt-2 mb-5 flex items-center gap-6">
        <SearchField
          label="Search your items"
          placeholder={`Search your ${counted(items.data.length, 'item', 'items')}`}
          value={search}
          onChange={setSearch}
        />
        <SortMenu options={SORTS} value={sort} onChange={setSort} />
      </div>
      {items.data.length === 0 ? (
        <p className="text-[15px] text-fg-subtle">You have no items yet.</p>
      ) : shown.length === 0 ? (
        <p className="text-[15px] text-fg-subtle">None of your items match.</p>
      ) : sort === 'rarest' || sort === 'commonest' ? (
        <RaritySections>
          {(sort === 'rarest' ? groups : [...groups].reverse()).map((group) => (
            <RaritySection
              key={group.rarity.id}
              rarity={group.rarity}
              detail={`${group.rarity.owned.toLocaleString()} of ${group.rarity.items.toLocaleString()}`}
            >
              <ItemGrid
                items={group.items}
                size={group.size}
                rarityOf={rarityOf}
                onOpen={(item) => setOpenId(item.id)}
              />
            </RaritySection>
          ))}
        </RaritySections>
      ) : (
        <div className="@container">
          <ItemGrid items={shown} size="small" rarityOf={rarityOf} onOpen={(item) => setOpenId(item.id)} />
        </div>
      )}
      {missing > 0 && search.trim() === '' && (
        <p className="mt-10 text-[13px] text-fg-subtle">
          {items.data.length === 0
            ? `${counted(missing, 'rarity', 'rarities')} to discover.`
            : `${counted(missing, 'more rarity', 'more rarities')} to discover.`}
        </p>
      )}
      {open && <ItemPopup item={open} rarity={rarityOf(open)} onClose={() => setOpenId(null)} />}
    </div>
  )
}

/** One item, to look at. `since` only for the player's own. */
export function ItemPopup({
  item,
  rarity,
  mine = true,
  onClose,
}: {
  item: OwnedItem
  rarity: Pick<RarityProgress, 'name' | 'color' | 'effect'> | undefined
  /** Whether it is from the player's own collection: then it says since when. */
  mine?: boolean
  onClose: () => void
}) {
  return (
    <Popup title={item.name} detail={item.author && `Created by ${item.author}`} onClose={onClose}>
      <div className="mt-5 flex flex-col items-start">
        {rarity && (
          <>
            <ItemImage rarity={rarity} src={item.imageUrl} />
            <div className="mt-4 max-w-full">
              <RarityLabel rarity={rarity} />
            </div>
          </>
        )}
        <p className="mt-3 w-full text-[15px] leading-[1.55] wrap-break-word whitespace-pre-line text-fg-muted">
          {item.description}
        </p>
        {mine && (
          <p className="mt-3 text-[13px] text-fg-subtle">
            Yours since {new Date(item.unlockedAt).toLocaleDateString(undefined, { dateStyle: 'long' })}
          </p>
        )}
      </div>
    </Popup>
  )
}
