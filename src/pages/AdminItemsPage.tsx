import { useState } from 'react'
import { useNavigate } from 'react-router'
import { toUserMessage } from '../api/errors'
import { useRarities } from '../api/gacha'
import { Button, ErrorMessage, ListRow, Page, RarityLabel, Section, Spinner } from '../components/ui'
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
    <Page
      title="Manage items"
      detail="What players collect. Open a rarity to see its items."
      action={
        <>
          <Button variant="ghost" onClick={() => navigate('/admin/items/rarities')}>
            Change the rarities
          </Button>
          <Button variant="secondary" disabled={list.length === 0} onClick={() => setAdding(true)}>
            Add an item
          </Button>
        </>
      }
    >
      {rarities.isPending && <Spinner label="Loading the rarities…" />}
      {rarities.error && <ErrorMessage>{toUserMessage(rarities.error)}</ErrorMessage>}
      {list.length > 0 && (
        <Section>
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
          <p className="border-t border-border pt-3 text-[13px] text-fg-muted">{countOf(total)} in total</p>
        </Section>
      )}
      {adding && (
        <ItemFormSheet item={null} rarities={list} rarityId={list[0].id} onClose={() => setAdding(false)} />
      )}
    </Page>
  )
}

function countOf(items: number): string {
  if (items === 0) return 'No items'
  return `${items.toLocaleString()} ${items === 1 ? 'item' : 'items'}`
}
