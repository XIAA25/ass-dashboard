import { useState } from 'react'
import { useNavigate } from 'react-router'
import { toUserMessage } from '../api/errors'
import { useRarities } from '../api/gacha'
import { Button, Card, ErrorMessage, ListRow, RarityLabel, Spinner } from '../components/ui'
import { percentText } from '../gacha/chances'
import { ItemFormSheet } from './ItemFormSheet'

/**
 * The admin's items (DESIGN.md, Manage items). The admin plays too, so this page shows the rarities with only their
 * numbers; the items are on each rarity's own page.
 */
export function AdminItemsPage() {
  const rarities = useRarities()
  const navigate = useNavigate()
  const [adding, setAdding] = useState(false)
  const list = rarities.data ?? []
  const total = list.reduce((sum, rarity) => sum + rarity.items, 0)

  return (
    <div className="flex max-w-[720px] flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h1 className="text-[28px] font-bold">Manage items</h1>
          <p className="text-[15px] text-fg-muted">What players collect. Open a rarity to see its items.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={() => navigate('/admin/items/rarities')}>
            Change the rarities
          </Button>
          <Button disabled={list.length === 0} onClick={() => setAdding(true)}>
            Add an item
          </Button>
        </div>
      </div>
      {rarities.isPending && <Spinner label="Loading the rarities…" />}
      {rarities.error && <ErrorMessage>{toUserMessage(rarities.error)}</ErrorMessage>}
      {list.length > 0 && (
        <Card>
          <ul aria-label="Rarities" className="flex flex-col divide-y divide-border">
            {list.map((rarity) => (
              <ListRow
                key={rarity.id}
                title={<RarityLabel rarity={rarity} />}
                detail={`${countOf(rarity.items)} · ${percentText(rarity.pullChance)}% of pulls`}
                onSelect={() => navigate(`/admin/items/${rarity.id}`)}
              />
            ))}
          </ul>
          <p className="border-t border-border px-2 pt-3 text-[13px] text-fg-muted">
            {countOf(total)} in total
          </p>
        </Card>
      )}
      {adding && (
        <ItemFormSheet item={null} rarities={list} rarityId={list[0].id} onClose={() => setAdding(false)} />
      )}
    </div>
  )
}

function countOf(items: number): string {
  if (items === 0) return 'No items'
  return `${items.toLocaleString()} ${items === 1 ? 'item' : 'items'}`
}
