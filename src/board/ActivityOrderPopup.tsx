import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { boardKeys, saveActivityOrder } from '../api/board'
import { toUserMessage } from '../api/errors'
import type { BoardActivity } from '../api/types'
import { Button, ErrorMessage, Popup, ReorderList } from '../components/ui'

/**
 * The player arranges the activities on their board (DESIGN.md, Your order; queue spec Q-D6). Saved with their account,
 * so it follows them to every device.
 */
export function ActivityOrderPopup({
  activities,
  onClose,
}: {
  /** The activities on the board, in the player's current order. */
  activities: BoardActivity[]
  onClose: () => void
}) {
  const queryClient = useQueryClient()
  // Only the ids are kept while arranging: names, and which activities exist, keep coming from the board.
  const [arranged, setArranged] = useState(() => activities.map((activity) => activity.id))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<unknown>(null)

  // One switched off meanwhile disappears; one switched on goes last, as it will on the board.
  const list = [
    ...arranged.flatMap((id) => activities.find((activity) => activity.id === id) ?? []),
    ...activities.filter((activity) => !arranged.includes(activity.id)),
  ]

  function moveTo(from: number, to: number) {
    const ids = list.map((activity) => activity.id)
    ids.splice(to, 0, ...ids.splice(from, 1))
    setArranged(ids)
  }

  async function save(activityIds: number[]) {
    setBusy(true)
    setError(null)
    try {
      await saveActivityOrder(activityIds)
      // Awaited, so the board already shows the new order when the popup closes.
      await queryClient.invalidateQueries({ queryKey: boardKeys.board })
      onClose()
    } catch (failure) {
      setError(failure)
      setBusy(false)
    }
  }

  return (
    <Popup
      title="Your order"
      detail="Drag to change it. Only you see this order, on all your devices."
      onClose={onClose}
      actions={
        <>
          <Button disabled={busy} onClick={() => void save(list.map((activity) => activity.id))}>
            Save my order
          </Button>
          <Button variant="text" disabled={busy} onClick={() => void save([])}>
            Back to alphabetical
          </Button>
        </>
      }
    >
      <div className="mt-3">
        <ReorderList label="Your order" items={list} onMove={moveTo}>
          {(activity) => <span className="truncate text-[15px]">{activity.name}</span>}
        </ReorderList>
        {error !== null && <ErrorMessage>{toUserMessage(error)}</ErrorMessage>}
      </div>
    </Popup>
  )
}
