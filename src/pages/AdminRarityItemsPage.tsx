import { useState } from 'react'
import { useParams } from 'react-router'
import { toUserMessage } from '../api/errors'
import { useAdminItems, useRarities } from '../api/gacha'
import { Button, ErrorMessage, Page, RarityFrame, RarityLabel, Section, Spinner } from '../components/ui'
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
    <Page
      title={rarity ? `${rarity.name} items` : 'Items'}
      detail={rarity && <RarityLabel rarity={rarity} />}
      back={{ to: '/admin/items', label: 'All rarities' }}
      action={
        rarity && (
          <Button variant="secondary" onClick={() => setEditing('new')}>
            Add an item
          </Button>
        )
      }
      width="wide"
    >
      {failure && <ErrorMessage>{toUserMessage(failure)}</ErrorMessage>}
      {(rarities.isPending || items.isPending) && <Spinner label="Loading the items…" />}
      {rarity && items.isSuccess && list.length === 0 && (
        <Section>
          <p className="text-[15px] text-fg-muted">
            No items yet. Until there is one, every pull of it is a creation.
          </p>
        </Section>
      )}
      {rarity && list.length > 0 && (
        <ul aria-label="Items" className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-6">
          {list.map((item) => (
            <li key={item.id}>
              <button
                type="button"
                onClick={() => setEditing(item.id)}
                className="flex w-full flex-col gap-2 rounded-lg text-left hover:text-secondary-ink"
              >
                <RarityFrame rarity={rarity}>
                  <img src={item.imageUrl} alt="" loading="lazy" className="size-full object-cover" />
                </RarityFrame>
                <span className="line-clamp-2 px-1 text-[15px] font-medium break-words">{item.name}</span>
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
    </Page>
  )
}
