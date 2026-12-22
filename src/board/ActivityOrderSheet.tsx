import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { boardKeys, saveActivityOrder } from '../api/board'
import { toUserMessage } from '../api/errors'
import type { BoardActivity } from '../api/types'
import { ArrowDownIcon, ArrowUpIcon, Button, ErrorMessage, IconButton, Sheet } from '../components/ui'

/**
 * The player arranges the activities on their board (DESIGN.md, Order sheet; queue spec Q-D6). Saved with their
 * account, so it follows them to every device. Up and down buttons rather than dragging: dragging fights with
 * scrolling on a phone and leaves out the keyboard.
 */
export function ActivityOrderSheet({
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

  function move(index: number, step: -1 | 1) {
    const ids = list.map((activity) => activity.id)
    ;[ids[index], ids[index + step]] = [ids[index + step], ids[index]]
    setArranged(ids)
  }

  async function save(activityIds: number[]) {
    setBusy(true)
    setError(null)
    try {
      await saveActivityOrder(activityIds)
      // Awaited, so the board already shows the new order when the sheet closes.
      await queryClient.invalidateQueries({ queryKey: boardKeys.board })
      onClose()
    } catch (failure) {
      setError(failure)
      setBusy(false)
    }
  }

  return (
    <Sheet
      title="Your order"
      subtitle="Only you see this order, on all your devices."
      onClose={onClose}
      footer={
        <>
          {error !== null && <ErrorMessage>{toUserMessage(error)}</ErrorMessage>}
          <Button size="lg" disabled={busy} onClick={() => void save(list.map((activity) => activity.id))}>
            Save my order
          </Button>
          <Button variant="ghost" disabled={busy} onClick={() => void save([])}>
            Back to alphabetical
          </Button>
        </>
      }
    >
      <ol aria-label="Your order" className="flex flex-col divide-y divide-border">
        {list.map((activity, index) => (
          <li key={activity.id} className="flex items-center gap-1 py-1">
            <span className="timer w-6 text-[13px] text-fg-subtle">{index + 1}</span>
            <span className="min-w-0 flex-1 truncate text-[15px] font-medium">{activity.name}</span>
            <IconButton
              label={`Move ${activity.name} up`}
              disabled={index === 0}
              onClick={() => move(index, -1)}
            >
              <ArrowUpIcon />
            </IconButton>
            <IconButton
              label={`Move ${activity.name} down`}
              disabled={index === list.length - 1}
              onClick={() => move(index, 1)}
            >
              <ArrowDownIcon />
            </IconButton>
          </li>
        ))}
      </ol>
    </Sheet>
  )
}
