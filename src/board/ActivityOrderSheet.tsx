import { useQueryClient } from '@tanstack/react-query'
import { useState, type PointerEvent } from 'react'
import { boardKeys, saveActivityOrder } from '../api/board'
import { toUserMessage } from '../api/errors'
import type { BoardActivity } from '../api/types'
import {
  ArrowDownIcon,
  ArrowUpIcon,
  Button,
  ErrorMessage,
  GripIcon,
  IconButton,
  Sheet,
} from '../components/ui'

/**
 * The player arranges the activities on their board (DESIGN.md, Order sheet; queue spec Q-D6). Saved with their
 * account, so it follows them to every device. Rows are dragged by their grip, so the rest of the row still scrolls
 * the list on a phone; the up and down buttons do the same for the keyboard and for screen readers.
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
  // The row being dragged: where the pointer took it and how far it went, in pixels.
  const [drag, setDrag] = useState<{
    id: number
    startY: number
    offset: number
    rowHeight: number
  } | null>(null)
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

  // While dragging, the list itself does not change: the rows are only shifted on screen, and the new order is taken
  // when the row is dropped. Moving the row in the page instead would make the browser lose the pointer.
  const dragged = drag ? list.findIndex((activity) => activity.id === drag.id) : -1

  /** The place the dragged row would take, for a distance dragged. */
  function targetOf(offset: number, rowHeight: number): number {
    return Math.min(list.length - 1, Math.max(0, dragged + Math.round(offset / rowHeight)))
  }

  /** How far a row is shown from its place: the dragged one follows the pointer, the others make room. */
  function shiftOf(index: number): number {
    if (!drag || dragged < 0) return 0
    const { offset, rowHeight } = drag
    if (index === dragged) {
      return Math.min((list.length - 1 - dragged) * rowHeight, Math.max(-dragged * rowHeight, offset))
    }
    const target = targetOf(offset, rowHeight)
    if (index > dragged && index <= target) return -rowHeight
    if (index < dragged && index >= target) return rowHeight
    return 0
  }

  function startDrag(event: PointerEvent<HTMLElement>, id: number) {
    const row = event.currentTarget.closest('li')
    if (event.button !== 0 || drag || !row) return
    // The grip keeps receiving the pointer when it leaves it.
    event.currentTarget.setPointerCapture(event.pointerId)
    setDrag({ id, startY: event.clientY, offset: 0, rowHeight: row.offsetHeight })
  }

  function drop(event: PointerEvent<HTMLElement>) {
    // The activity can have been switched off while it was dragged.
    if (drag && dragged >= 0) moveTo(dragged, targetOf(event.clientY - drag.startY, drag.rowHeight))
    setDrag(null)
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
          <li
            key={activity.id}
            style={{ transform: `translateY(${shiftOf(index)}px)` }}
            className={`flex items-center gap-1 py-1 ${
              index === dragged
                ? 'relative z-10 rounded-lg bg-surface shadow-float'
                : drag
                  ? 'transition-transform'
                  : ''
            }`}
          >
            {/* Hidden from screen readers: the arrows do the same. Only the grip stops the page from scrolling. */}
            <span
              aria-hidden="true"
              data-testid={`grip-${activity.id}`}
              onPointerDown={(event) => startDrag(event, activity.id)}
              onPointerMove={(event) => {
                if (drag) setDrag({ ...drag, offset: event.clientY - drag.startY })
              }}
              onPointerUp={drop}
              onPointerCancel={() => setDrag(null)}
              className="-ml-3 flex size-11 shrink-0 cursor-grab touch-none items-center justify-center text-fg-subtle select-none active:cursor-grabbing"
            >
              <GripIcon />
            </span>
            <span className="min-w-0 flex-1 truncate text-[15px] font-medium">{activity.name}</span>
            <IconButton
              label={`Move ${activity.name} up`}
              disabled={index === 0}
              onClick={() => moveTo(index, index - 1)}
            >
              <ArrowUpIcon />
            </IconButton>
            <IconButton
              label={`Move ${activity.name} down`}
              disabled={index === list.length - 1}
              onClick={() => moveTo(index, index + 1)}
            >
              <ArrowDownIcon />
            </IconButton>
          </li>
        ))}
      </ol>
    </Sheet>
  )
}
