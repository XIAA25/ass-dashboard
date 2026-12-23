import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { toUserMessage } from '../api/errors'
import { useAdminItems, useRarities } from '../api/gacha'
import { Button, Card, ErrorMessage, RarityFrame, RarityLabel, Spinner } from '../components/ui'
import { ItemFormSheet } from './ItemFormSheet'

/** Every item of one rarity (DESIGN.md, Manage items): add, edit, delete. */
export function AdminRarityItemsPage() {
  const rarityId = Number(useParams().rarityId)
  const rarities = useRarities()
  const items = useAdminItems(rarityId)
  const [editing, setEditing] = useState<number | 'new' | null>(null)

  const rarity = rarities.data?.find((candidate) => candidate.id === rarityId)
  const list = items.data ?? []
  const edited = list.find((item) => item.id === editing) ?? null
  const failure = rarities.error ?? items.error

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-col items-start gap-2">
          <Link to="/admin/items" className="text-[13px] font-semibold text-secondary-ink hover:underline">
            All rarities
          </Link>
          <h1 className="text-[28px] font-bold">{rarity ? `${rarity.name} items` : 'Items'}</h1>
          {rarity && <RarityLabel rarity={rarity} />}
        </div>
        {rarity && <Button onClick={() => setEditing('new')}>Add an item</Button>}
      </div>
      {failure && <ErrorMessage>{toUserMessage(failure)}</ErrorMessage>}
      {(rarities.isPending || items.isPending) && <Spinner label="Loading the items…" />}
      {rarity && items.isSuccess && list.length === 0 && (
        <Card>
          <p className="text-[15px] text-fg-muted">
            No items yet. Until there is one, every pull of it is a creation.
          </p>
        </Card>
      )}
      {rarity && list.length > 0 && (
        <ul aria-label="Items" className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-6">
          {list.map((item) => (
            <li key={item.id}>
              <button
                type="button"
                onClick={() => setEditing(item.id)}
                className="flex w-full flex-col gap-2 rounded-2xl text-left hover:text-secondary-ink"
              >
                <RarityFrame rarity={rarity}>
                  <img src={item.imageUrl} alt="" loading="lazy" className="size-full object-cover" />
                </RarityFrame>
                <span className="line-clamp-2 px-1 text-[15px] font-semibold break-words">{item.name}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {rarity && rarities.data && (editing === 'new' || edited) && (
        <ItemFormSheet
          item={edited}
          rarities={rarities.data}
          rarityId={rarityId}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  )
}
