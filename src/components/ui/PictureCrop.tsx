import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { dragged, squareOf, zoomed, ZOOM_MAX, type Crop } from '../../lib/crop'
import { MinusIcon, PlusIcon } from './icons'
import { ItemImage, type RarityLook } from './Rarity'

type Point = { x: number; y: number }

/** How far an arrow key moves the picture, as a part of the square's side. */
const KEY_STEP = 0.03
const KEYS: Record<string, Point> = {
  ArrowLeft: { x: KEY_STEP, y: 0 },
  ArrowRight: { x: -KEY_STEP, y: 0 },
  ArrowUp: { x: 0, y: KEY_STEP },
  ArrowDown: { x: 0, y: -KEY_STEP },
}

/** The chosen picture, to drag and zoom until the right square of it shows (DESIGN.md, Create an item). */
export function PictureCrop({
  rarity,
  src,
  crop,
  onAdjust,
}: {
  rarity: RarityLook
  src: string
  crop: Crop
  onAdjust: (change: (crop: Crop) => Crop) => void
}) {
  // The picture's own size, known once it is loaded.
  const [size, setSize] = useState<{ width: number; height: number } | null>(null)
  // Where each finger is, or the mouse while its button is down.
  const pointers = useRef(new Map<number, Point>())

  function hold(event: PointerEvent<HTMLButtonElement>) {
    event.currentTarget.setPointerCapture(event.pointerId)
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY })
  }

  function move(event: PointerEvent<HTMLButtonElement>) {
    if (!size || !pointers.current.has(event.pointerId)) return
    const before = [...pointers.current.values()]
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY })
    const after = [...pointers.current.values()]

    const side = event.currentTarget.clientWidth
    const right = (middle(after).x - middle(before).x) / side
    const down = (middle(after).y - middle(before).y) / side
    // Two fingers: twice as far apart is twice as large.
    const growth = before.length === 2 ? distance(after) / Math.max(1, distance(before)) : 1
    onAdjust((current) => dragged(size, zoomed(current, current.zoom * growth), right, down))
  }

  function release(event: PointerEvent) {
    pointers.current.delete(event.pointerId)
  }

  function moveByKey(event: KeyboardEvent) {
    const step = KEYS[event.key]
    if (!size || !step) return
    // The arrows would scroll the page as well.
    event.preventDefault()
    onAdjust((current) => dragged(size, current, step.x, step.y))
  }

  const square = size && squareOf(size, crop)
  return (
    <>
      <ItemImage rarity={rarity} src={src}>
        <button
          type="button"
          aria-label="Your picture. Drag it, or use the arrow keys, to choose the part you want."
          onPointerDown={hold}
          onPointerMove={move}
          onPointerUp={release}
          onPointerCancel={release}
          onKeyDown={moveByKey}
          className="relative block size-full cursor-grab touch-none overflow-hidden rounded-xl bg-surface-2 outline-offset-4 select-none active:cursor-grabbing"
        >
          <img
            src={src}
            alt=""
            draggable={false}
            onLoad={({ currentTarget: { naturalWidth, naturalHeight } }) =>
              setSize({ width: naturalWidth, height: naturalHeight })
            }
            className={`pointer-events-none absolute max-w-none ${square ? '' : 'invisible'}`}
            style={
              size && square
                ? {
                    width: percent(size.width / square.side),
                    height: percent(size.height / square.side),
                    left: percent(-square.left / square.side),
                    top: percent(-square.top / square.side),
                  }
                : undefined
            }
          />
        </button>
      </ItemImage>
      <div className="flex h-11 items-center gap-2.5 text-fg-subtle">
        <MinusIcon size={16} className="shrink-0" />
        <input
          type="range"
          aria-label="Zoom"
          min={1}
          max={ZOOM_MAX}
          step={0.01}
          value={crop.zoom}
          onChange={(event) => {
            const zoom = Number(event.target.value)
            onAdjust((current) => zoomed(current, zoom))
          }}
          className="h-11 min-w-0 flex-1 cursor-pointer accent-fg"
        />
        <PlusIcon size={16} className="shrink-0" />
      </div>
    </>
  )
}

function middle(points: Point[]): Point {
  return {
    x: points.reduce((sum, point) => sum + point.x, 0) / points.length,
    y: points.reduce((sum, point) => sum + point.y, 0) / points.length,
  }
}

function distance([first, second]: Point[]) {
  return Math.hypot(first.x - second.x, first.y - second.y)
}

function percent(part: number) {
  return `${part * 100}%`
}
