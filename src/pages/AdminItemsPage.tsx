import { useState } from 'react'
import { useNavigate } from 'react-router'
import { counted } from '../achievements/words'
import { toUserMessage } from '../api/errors'
import { useRarities } from '../api/gacha'
import { Button, ErrorMessage, List, ListRow, Page, QuietLink, RarityLabel, Spinner } from '../components/ui'
import { percentText } from '../gacha/chances'
import { EditItemPopup } from './EditItemPopup'

/**
 * The admin's items (DESIGN.md, Lists to manage). The admin plays too, so this page shows the rarities with only their
 * numbers; the items are on each rarity's own page.
 */
export function AdminItemsPage() {
  const rarities = useRarities()
  const navigate = useNavigate()
  const [adding, setAdding] = useState(false)
  const list = rarities.data ?? []

  return (
    <Page
      title="Items"
      action={
        <Button variant="add" disabled={list.length === 0} onClick={() => setAdding(true)}>
          Add an item
        </Button>
      }
    >
      {rarities.isPending && <Spinner label="Loading the rarities…" />}
      {rarities.error && <ErrorMessage>{toUserMessage(rarities.error)}</ErrorMessage>}
      {list.length > 0 && (
        <div>
          <List label="Rarities">
            {list.map((rarity) => (
              <ListRow
                key={rarity.id}
                title={<RarityLabel rarity={rarity} />}
                value={
                  <span className="flex gap-3 tabular-nums">
                    {counted(rarity.items, 'item', 'items')}
                    <span className="w-14 text-right">{percentText(rarity.pullChance)}%</span>
                  </span>
                }
                arrow={false}
                onSelect={() => navigate(`/admin/items/${rarity.id}`)}
              />
            ))}
          </List>
          <div className="mt-2">
            <QuietLink to="/admin/items/rarities">Change the rarities</QuietLink>
          </div>
        </div>
      )}
      {adding && (
        <EditItemPopup item={null} rarities={list} rarityId={list[0].id} onClose={() => setAdding(false)} />
      )}
    </Page>
  )
}
