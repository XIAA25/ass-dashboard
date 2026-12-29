import { ItemImage, type RarityLook } from './Rarity'

/**
 * An item's picture, chosen where it will be shown (DESIGN.md, Create an item): an empty square to tap, then the picture
 * with "Change picture" under it. It opens the device's own file picker.
 */
export function PictureField({
  rarity,
  src,
  onChoose,
}: {
  rarity: RarityLook
  /** The picture so far. */
  src: string | null
  onChoose: (image: File) => void
}) {
  return (
    <label
      htmlFor="item-image"
      className="block rounded-xl outline-offset-4 has-focus-visible:outline-2 has-focus-visible:outline-secondary"
    >
      {src ? (
        <>
          <ItemImage rarity={rarity} src={src} alt="Your picture" />
          <span className="flex h-11 items-center text-sm text-fg-subtle hover:text-fg">Change picture</span>
        </>
      ) : (
        <span className="mb-11 flex aspect-square flex-col items-center justify-center gap-0.5 rounded-xl bg-surface-2 px-4 text-center">
          <span className="text-[15px]">Choose a picture</span>
          <span className="text-[13px] text-fg-subtle">
            It is cropped to a square. PNG, JPEG or WebP, up to 10 MB.
          </span>
        </span>
      )}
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
    </label>
  )
}
