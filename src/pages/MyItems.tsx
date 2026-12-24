import { useState } from 'react'
import { toUserMessage } from '../api/errors'
import { useMyItems } from '../api/gacha'
import type { OwnedItem, RarityProgress } from '../api/types'
import {
  Section,
  ErrorMessage,
  RarityFrame,
  RarityLabel,
  SelectField,
  Sheet,
  Spinner,
  TextField,
} from '../components/ui'
import { COLLECTION_SORT_WORDS, searchItems, sortItems, type CollectionSort } from '../gacha/collection'

const SORTS = (Object.keys(COLLECTION_SORT_WORDS) as CollectionSort[]).map((value) => ({
  value,
  label: COLLECTION_SORT_WORDS[value],
}))

/** The player's collection: grouped per rarity when sorted by it, otherwise one grid. */
export function MyItems({ rarities }: { rarities: RarityProgress[] }) {
  const items = useMyItems()
  const [search, setSearch] = useState('')
  const [sort, setSort] = useState<CollectionSort>('rarest')
  const [openId, setOpenId] = useState<number | null>(null)

  if (items.isPending) return <Spinner />
  if (items.isError) return <ErrorMessage>{toUserMessage(items.error)}</ErrorMessage>

  const total = rarities.reduce((sum, rarity) => sum + rarity.items, 0)
  const shown = sortItems(searchItems(items.data, search), sort, rarities)
  const searching = search.trim() !== ''
  const perRarity = sort === 'rarest' || sort === 'commonest'
  const groups = sort === 'rarest' ? [...rarities].reverse() : rarities
  const open = items.data.find((item) => item.id === openId)

  return (
    <>
      <p className="text-[15px] text-fg-muted">
        You have{' '}
        <span className="font-medium text-fg">
          {items.data.length.toLocaleString()} of {total.toLocaleString()}
        </span>{' '}
        items.
      </p>
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          id="items-search"
          label="Search"
          type="search"
          placeholder="Name or description"
          autoComplete="off"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
        <SelectField
          id="items-sort"
          label="Sort by"
          options={SORTS}
          value={sort}
          onChange={(event) => setSort(event.target.value as CollectionSort)}
        />
      </div>
      {searching && shown.length === 0 ? (
        <Section>
          <p className="text-[15px] text-fg-subtle">None of your items match.</p>
        </Section>
      ) : perRarity ? (
        groups.map((rarity) => {
          const group = shown.filter((item) => item.rarityId === rarity.id)
          // While searching, only what was found; otherwise every rarity, with how far the player is.
          if (searching && group.length === 0) return null
          return (
            <section key={rarity.id} aria-label={rarity.name} className="flex flex-col gap-3">
              <h2 className="flex items-center gap-3">
                <RarityLabel rarity={rarity} />
                <span className="font-sans text-[13px] font-normal tracking-normal text-fg-subtle">
                  {rarity.owned.toLocaleString()} of {rarity.items.toLocaleString()}
                </span>
              </h2>
              {group.length > 0 && <ItemGrid items={group} rarities={rarities} onOpen={setOpenId} />}
            </section>
          )
        })
      ) : shown.length === 0 ? (
        <Section>
          <p className="text-[15px] text-fg-subtle">You have no items yet.</p>
        </Section>
      ) : (
        <ItemGrid items={shown} rarities={rarities} onOpen={setOpenId} />
      )}
      {open && (
        <ItemSheet
          item={open}
          rarity={rarities.find((rarity) => rarity.id === open.rarityId)}
          onClose={() => setOpenId(null)}
        />
      )}
    </>
  )
}

function ItemGrid({
  items,
  rarities,
  onOpen,
}: {
  items: OwnedItem[]
  rarities: RarityProgress[]
  onOpen: (id: number) => void
}) {
  return (
    <ul aria-label="Items" className="grid grid-cols-3 gap-4 sm:grid-cols-5">
      {items.map((item) => {
        const rarity = rarities.find((candidate) => candidate.id === item.rarityId)
        return (
          <li key={item.id}>
            <button
              type="button"
              onClick={() => onOpen(item.id)}
              className="flex w-full flex-col gap-2 rounded-lg text-left hover:text-secondary-ink"
            >
              {rarity && (
                <RarityFrame rarity={rarity}>
                  <img src={item.imageUrl} alt="" loading="lazy" className="size-full object-cover" />
                </RarityFrame>
              )}
              <span className="line-clamp-2 px-1 text-[13px] font-medium break-words">{item.name}</span>
            </button>
          </li>
        )
      })}
    </ul>
  )
}

function ItemSheet({
  item,
  rarity,
  onClose,
}: {
  item: OwnedItem
  rarity: RarityProgress | undefined
  onClose: () => void
}) {
  return (
    <Sheet
      title={item.name}
      label={item.name}
      subtitle={`Yours since ${new Date(item.unlockedAt).toLocaleDateString()}`}
      onClose={onClose}
    >
      <div className="flex flex-col items-center gap-4 pb-5">
        {rarity && (
          <>
            <div className="w-64 max-w-full">
              <RarityFrame rarity={rarity}>
                <img src={item.imageUrl} alt="" className="size-full object-cover" />
              </RarityFrame>
            </div>
            <RarityLabel rarity={rarity} />
          </>
        )}
        <p className="w-full text-[15px] break-words whitespace-pre-line text-fg-muted">{item.description}</p>
        {item.author && <p className="w-full text-[13px] text-fg-subtle">Created by {item.author}</p>}
      </div>
    </Sheet>
  )
}
