/** Opens the device's own file picker for an item's image, with what is allowed under it. */
export function ImageFileButton({
  chosen,
  onChoose,
}: {
  /** Whether there is an image already. */
  chosen: boolean
  onChoose: (image: File) => void
}) {
  return (
    <>
      <label
        htmlFor="item-image"
        className="inline-flex h-11 items-center self-start rounded-md text-sm font-medium text-primary-ink focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-secondary hover:text-fg"
      >
        {chosen ? 'Replace the image' : 'Choose an image'}
        <input
          id="item-image"
          type="file"
          accept="image/png,image/jpeg,image/webp"
          onChange={(event) => {
            // Closing the picker without choosing keeps the image there was.
            const file = event.target.files?.[0]
            if (file) onChoose(file)
          }}
          className="sr-only"
        />
      </label>
      <p className="text-[13px] text-fg-subtle">PNG, JPEG or WebP, up to 10 MB. Shown as a square.</p>
    </>
  )
}
