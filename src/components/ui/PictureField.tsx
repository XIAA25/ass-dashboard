import type { Crop } from '../../lib/crop'
import type { ChosenPicture } from '../../lib/useChosenPicture'
import { useObjectUrl } from '../../lib/useObjectUrl'
import { PictureCrop } from './PictureCrop'
import { ItemImage, type RarityLook } from './Rarity'

/**
 * An item's picture, chosen where it will be shown (DESIGN.md, Create an item): an empty square to tap, then the picture
 * to drag and zoom, with "Change picture" under it. Both open the device's own file picker.
 */
export function PictureField({
  rarity,
  chosen,
  currentUrl = null,
  onChoose,
  onAdjust,
}: {
  rarity: RarityLook
  /** The new picture so far. */
  chosen: ChosenPicture | null
  /** The picture the item has already, shown until another is chosen. */
  currentUrl?: string | null
  onChoose: (image: File) => void
  onAdjust: (change: (crop: Crop) => Crop) => void
}) {
  const chosenUrl = useObjectUrl(chosen?.file ?? null)
  return (
    <div className="group relative">
      <input
        id="item-image"
        type="file"
        accept="image/png,image/jpeg,image/webp"
        onChange={(event) => {
          // Closing the picker without choosing keeps the picture there was.
          const file = event.target.files?.[0]
          if (file) onChoose(file)
          // Another picture can replace it (PictureSuggestions): choosing the same file again must count as a change.
          event.target.value = ''
        }}
        className="sr-only"
      />
      {chosen && chosenUrl ? (
        <>
          <PictureCrop
            key={chosenUrl}
            rarity={rarity}
            src={chosenUrl}
            crop={chosen.crop}
            onAdjust={onAdjust}
          />
          <div className="flex items-center justify-between gap-2">
            <span className="text-[13px] text-fg-subtle">Drag to move</span>
            <label htmlFor="item-image" className={CHANGE}>
              Change picture
            </label>
          </div>
        </>
      ) : currentUrl ? (
        <label htmlFor="item-image" className="block">
          <ItemImage rarity={rarity} src={currentUrl} alt="Your picture" />
          <span className={CHANGE}>Change picture</span>
        </label>
      ) : (
        <label
          htmlFor="item-image"
          className={`mb-11 flex aspect-square flex-col items-center justify-center gap-0.5 rounded-xl bg-surface-2 px-4 text-center ${FOCUS}`}
        >
          <span className="text-[15px]">Choose a picture</span>
          <span className="text-[13px] text-fg-subtle">
            It is cropped to a square. PNG, JPEG or WebP, up to 10 MB.
          </span>
        </label>
      )}
    </div>
  )
}

/** The file input itself is invisible, so what opens it shows its focus. */
const FOCUS =
  'group-has-[input[type=file]:focus-visible]:outline-2 group-has-[input[type=file]:focus-visible]:outline-secondary'
const CHANGE = `flex h-11 cursor-pointer items-center rounded text-sm text-fg-subtle hover:text-fg ${FOCUS}`
