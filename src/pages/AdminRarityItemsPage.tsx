import { useState } from 'react'
import { useParams } from 'react-router'
import { counted } from '../achievements/words'
import { toUserMessage } from '../api/errors'
import { useAdminItems, useRarities } from '../api/gacha'
import { Button, ErrorMessage, Page, RarityLabel, Spinner } from '../components/ui'
import { EditItemPopup } from './EditItemPopup'
import { ItemGrid } from './ItemGrid'

/** Every item of one rarity (DESIGN.md, Lists to manage): add, edit, delete. */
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
      title={
        <h1 className="flex items-center gap-3 text-sm font-normal tracking-normal text-fg-subtle">
          {rarity ? <RarityLabel rarity={rarity} /> : 'Items'}
          {rarity && items.isSuccess && counted(list.length, 'item', 'items')}
        </h1>
      }
      back={{ to: '/admin/items', label: 'Items' }}
      action={
        rarity && (
          <Button variant="add" onClick={() => setEditing('new')}>
            Add an item
          </Button>
        )
      }
      width="wide"
    >
      {failure && <ErrorMessage>{toUserMessage(failure)}</ErrorMessage>}
      {(rarities.isPending || items.isPending) && <Spinner label="Loading the items…" />}
      {rarity && items.isSuccess && list.length === 0 && (
        <p className="text-[15px] text-fg-muted">
          No items yet. Until there is one, every pull of it is a creation.
        </p>
      )}
      {rarity && list.length > 0 && (
        <div className="@container">
          <ItemGrid
            items={list}
            size="medium"
            rarityOf={() => rarity}
            onOpen={(item) => setEditing(item.id)}
          />
        </div>
      )}
      {rarity && rarities.data && (editing === 'new' || edited) && (
        <EditItemPopup
          item={edited}
          rarities={rarities.data}
          rarityId={rarityId}
          onClose={() => setEditing(null)}
        />
      )}
    </Page>
  )
}
