import { useState, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react'
import { GripIcon } from './icons'

/**
 * A list whose rows can be put in another order (DESIGN.md, Your order). A row is dragged by its grip only, so the rest of
 * it still scrolls the page on a phone. The grip is also a button: the arrow keys move its row, for a keyboard and a
 * screen reader.
 */
export function ReorderList<Item extends { id: number | string; name: string }>({
  label,
  items,
  lines = false,
  onMove,
  children,
}: {
  label: string
  items: Item[]
  /** A thin line between the rows: on a page, not in a popup. */
  lines?: boolean
  onMove: (from: number, to: number) => void
  /** What a row shows beside its grip. */
  children: (item: Item, index: number) => ReactNode
}) {
  // The row being dragged: where the pointer took it and how far it went, in pixels.
  const [drag, setDrag] = useState<{
    id: Item['id']
    startY: number
    offset: number
    rowHeight: number
  } | null>(null)
  const [moved, setMoved] = useState('')

  // While dragging, the list itself does not change: the rows are only shifted on screen, and the new order is taken
  // when the row is dropped. Moving the row in the page instead would make the browser lose the pointer.
  const dragged = drag ? items.findIndex((item) => item.id === drag.id) : -1

  /** The place the dragged row would take, for a distance dragged. */
  function targetOf(offset: number, rowHeight: number): number {
    return Math.min(items.length - 1, Math.max(0, dragged + Math.round(offset / rowHeight)))
  }

  /** How far a row is shown from its place: the dragged one follows the pointer, the others make room. */
  function shiftOf(index: number): number {
    if (!drag || dragged < 0) return 0
    const { offset, rowHeight } = drag
    if (index === dragged) {
      return Math.min((items.length - 1 - dragged) * rowHeight, Math.max(-dragged * rowHeight, offset))
    }
    const target = targetOf(offset, rowHeight)
    if (index > dragged && index <= target) return -rowHeight
    if (index < dragged && index >= target) return rowHeight
    return 0
  }

  function startDrag(event: PointerEvent<HTMLElement>, id: Item['id']) {
    const row = event.currentTarget.closest('li')
    if (event.button !== 0 || drag || !row) return
    // The grip keeps receiving the pointer when it leaves it.
    event.currentTarget.setPointerCapture(event.pointerId)
    setDrag({ id, startY: event.clientY, offset: 0, rowHeight: row.offsetHeight })
  }

  function drop(event: PointerEvent<HTMLElement>) {
    // The row can be gone by now: an activity that was switched off while it was dragged.
    if (drag && dragged >= 0) {
      const target = targetOf(event.clientY - drag.startY, drag.rowHeight)
      if (target !== dragged) onMove(dragged, target)
    }
    setDrag(null)
  }

  function moveByKey(event: KeyboardEvent, item: Item, index: number) {
    const step = event.key === 'ArrowDown' ? 1 : event.key === 'ArrowUp' ? -1 : 0
    if (step === 0) return
    event.preventDefault()
    const target = index + step
    if (target < 0 || target >= items.length) return
    onMove(index, target)
    setMoved(`${item.name}, ${target + 1} of ${items.length}`)
  }

  return (
    <>
      <ol
        aria-label={label}
        className={`flex flex-col ${lines ? 'divide-y divide-border border-t border-border' : ''}`}
      >
        {items.map((item, index) => (
          <li
            key={item.id}
            style={{ transform: `translateY(${shiftOf(index)}px)` }}
            className={`flex items-center gap-2 ${lines ? 'py-1.5' : ''} ${
              index === dragged
                ? 'relative z-10 rounded-lg bg-surface shadow-float'
                : drag
                  ? 'transition-transform'
                  : ''
            }`}
          >
            <div className="flex min-w-0 flex-1 items-center gap-4">{children(item, index)}</div>
            <button
              type="button"
              aria-label={`Move ${item.name}`}
              aria-description="Drag it, or press the up and down arrow keys"
              title="Drag, or use the arrow keys"
              data-testid={`grip-${item.id}`}
              onPointerDown={(event) => startDrag(event, item.id)}
              onPointerMove={(event) => {
                if (drag) setDrag({ ...drag, offset: event.clientY - drag.startY })
              }}
              onPointerUp={drop}
              onPointerCancel={() => setDrag(null)}
              onKeyDown={(event) => moveByKey(event, item, index)}
              className="-mr-3 flex size-11 shrink-0 cursor-grab touch-none items-center justify-center rounded-lg text-fg-subtle select-none hover:text-fg active:cursor-grabbing"
            >
              <GripIcon size={16} />
            </button>
          </li>
        ))}
      </ol>
      <p role="status" className="sr-only">
        {moved}
      </p>
    </>
  )
}
