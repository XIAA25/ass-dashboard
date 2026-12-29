import { useEffect, useState } from 'react'
import { usePictureSuggestions, useSuggestedPicture } from '../api/gacha'
import { Button } from '../components/ui'
import { useObjectUrl } from '../lib/useObjectUrl'

const SHOWN = 6
const PLACES = Array.from({ length: SHOWN }, (_, place) => place)
const GRID = 'grid grid-cols-6 gap-2'

/**
 * Six pictures from the web for an item's name (DESIGN.md, Create an item). Nothing is picked by itself: a name can mean
 * several things.
 */
export function PictureSuggestions({
  name,
  chosen,
  onChoose,
}: {
  /** The name once typing has stopped. Empty: nothing is shown. */
  name: string
  /** The item's picture so far, from here or from the device. */
  chosen: File | null
  onChoose: (picture: File) => void
}) {
  const suggestions = usePictureSuggestions(name)

  if (name === '') return null
  if (suggestions.isPending) {
    return (
      <div>
        <Header text="Looking for pictures…" />
        <div className={GRID}>
          {PLACES.map((place) => (
            <span key={place} className="aspect-square rounded-lg bg-surface-2" />
          ))}
        </div>
      </div>
    )
  }
  // A search that failed is the same to a player as one that found nothing.
  const addresses = (suggestions.data ?? []).map((suggestion) => suggestion.imageUrl)
  return <Choices key={name} addresses={addresses} chosen={chosen} onChoose={onChoose} />
}

function Choices({
  addresses,
  chosen,
  onChoose,
}: {
  addresses: string[]
  chosen: File | null
  onChoose: (picture: File) => void
}) {
  // Which suggestion is in each of the six places, and the first one that had no place yet.
  const [{ shown, next }, setRow] = useState(() => rowFrom(0, addresses.length))
  const [anyLoaded, setAnyLoaded] = useState(false)

  /** A picture its site doesn't give makes way for the next one; the others stay where they are. */
  function replace(failed: number) {
    setRow((row) => {
      const spare = row.next < addresses.length ? [row.next] : []
      return {
        shown: row.shown.flatMap((index) => (index === failed ? spare : [index])),
        next: row.next + spare.length,
      }
    })
  }

  function showOthers() {
    setAnyLoaded(false)
    // After the last ones, the first ones again.
    setRow(rowFrom(next < addresses.length ? next : 0, addresses.length))
  }

  const text =
    shown.length === 0
      ? 'No pictures found. Choose your own.'
      : anyLoaded
        ? 'Pick a picture, or choose your own.'
        : 'Looking for pictures…'
  return (
    <div>
      <Header text={text} onOthers={addresses.length > SHOWN ? showOthers : undefined} />
      {shown.length > 0 && (
        <div role="group" aria-label="Pictures from the web" className={GRID}>
          {shown.map((index, place) => (
            <Suggestion
              key={index}
              address={addresses[index]}
              label={`Picture ${place + 1} of ${shown.length}`}
              chosen={chosen}
              onChoose={onChoose}
              onLoaded={() => setAnyLoaded(true)}
              onFailed={() => replace(index)}
            />
          ))}
        </div>
      )}
    </div>
  )
}

function rowFrom(first: number, total: number) {
  const shown = PLACES.map((place) => first + place).filter((index) => index < total)
  return { shown, next: first + shown.length }
}

function Header({ text, onOthers }: { text: string; onOthers?: () => void }) {
  return (
    <div className="flex min-h-11 items-center justify-between gap-4">
      <p role="status" className="text-[13px] text-fg-subtle">
        {text}
      </p>
      {onOthers && (
        <Button type="button" variant="text" onClick={onOthers}>
          Other pictures
        </Button>
      )}
    </div>
  )
}

/** One of the six: a grey square until its picture is there. */
function Suggestion({
  address,
  label,
  chosen,
  onChoose,
  onLoaded,
  onFailed,
}: {
  address: string
  label: string
  chosen: File | null
  onChoose: (picture: File) => void
  onLoaded: () => void
  onFailed: () => void
}) {
  const { data: picture, isError } = useSuggestedPicture(address)
  const src = useObjectUrl(picture ?? null)
  const loaded = picture !== undefined

  // Only when the answer comes in: the callbacks are new on every render.
  useEffect(() => {
    if (loaded) onLoaded()
    if (isError) onFailed()
  }, [loaded, isError])

  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={loaded && picture === chosen}
      disabled={!loaded}
      onClick={() => picture && onChoose(picture)}
      className="aspect-square rounded-lg bg-surface-2 outline-offset-2 aria-pressed:outline-2 aria-pressed:outline-fg"
    >
      {src && <img src={src} alt="" className="size-full rounded-lg object-cover" />}
    </button>
  )
}
