import { useQueryClient } from '@tanstack/react-query'
import { useEffect, useState, type FormEvent } from 'react'
import { toUserMessage } from '../api/errors'
import { deleteItem, gachaKeys, saveItem } from '../api/gacha'
import type { AdminItem, Rarity } from '../api/types'
import {
  Button,
  ErrorMessage,
  RarityFrame,
  RarityLabel,
  SelectField,
  Sheet,
  TextArea,
  TextField,
} from '../components/ui'

const FORM_ID = 'item-form'

/** Adds an item, or edits or deletes one (DESIGN.md, Manage items). */
export function ItemFormSheet({
  item,
  rarities,
  rarityId,
  onClose,
}: {
  /** The item to edit; null adds a new one. */
  item: AdminItem | null
  rarities: Rarity[]
  /** The rarity a new item starts with. */
  rarityId: number
  onClose: () => void
}) {
  const queryClient = useQueryClient()
  const [name, setName] = useState(item?.name ?? '')
  const [description, setDescription] = useState(item?.description ?? '')
  const [chosenRarityId, setChosenRarityId] = useState(item?.rarityId ?? rarityId)
  const [image, setImage] = useState<File | null>(null)
  const [confirming, setConfirming] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<unknown>(null)
  const chosenImageUrl = useObjectUrl(image)

  const rarity = rarities.find((candidate) => candidate.id === chosenRarityId) ?? rarities[0]
  const imageUrl = chosenImageUrl ?? item?.imageUrl
  const complete = name.trim() !== '' && description.trim() !== '' && imageUrl !== undefined

  async function run(action: () => Promise<unknown>) {
    setBusy(true)
    setError(null)
    try {
      await action()
      // Awaited, so the page already shows the change when the sheet closes.
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: gachaKeys.rarities }),
        queryClient.invalidateQueries({ queryKey: gachaKeys.allItems }),
      ])
      onClose()
    } catch (failure) {
      setError(failure)
      setBusy(false)
    }
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    void run(() => saveItem(item?.id ?? null, { name, description, rarityId: chosenRarityId, image }))
  }

  if (item && confirming) {
    return (
      <Sheet
        title={`Delete ${item.name}?`}
        onClose={onClose}
        footer={
          <>
            {error !== null && <ErrorMessage>{toUserMessage(error)}</ErrorMessage>}
            <Button variant="secondary" size="lg" disabled={busy} onClick={() => setConfirming(false)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              size="lg"
              disabled={busy}
              onClick={() => void run(() => deleteItem(item.id))}
            >
              Delete it
            </Button>
          </>
        }
      >
        <p className="pb-2 text-[15px]">
          It disappears for everyone, also for players who have it. They get nothing back. This can’t be
          undone.
        </p>
      </Sheet>
    )
  }

  return (
    <Sheet
      title={item ? `Edit ${item.name}` : 'Add an item'}
      onClose={onClose}
      footer={
        <>
          {error !== null && <ErrorMessage>{toUserMessage(error)}</ErrorMessage>}
          <Button type="submit" form={FORM_ID} size="lg" disabled={busy || !complete}>
            {item ? 'Save changes' : 'Add the item'}
          </Button>
          {item && (
            <Button variant="danger" size="lg" disabled={busy} onClick={() => setConfirming(true)}>
              Delete this item
            </Button>
          )}
        </>
      }
    >
      <form id={FORM_ID} onSubmit={handleSubmit} className="flex flex-col gap-5 pb-2">
        <TextField
          id="item-name"
          label="Name"
          hint="Every item needs its own name, in any rarity."
          value={name}
          maxLength={60}
          required
          autoComplete="off"
          onChange={(event) => setName(event.target.value)}
        />
        <TextArea
          id="item-description"
          label="Description"
          value={description}
          maxLength={500}
          required
          onChange={(event) => setDescription(event.target.value)}
        />
        <SelectField
          id="item-rarity"
          label="Rarity"
          options={rarities.map((option) => ({ value: String(option.id), label: option.name }))}
          value={chosenRarityId}
          onChange={(event) => setChosenRarityId(Number(event.target.value))}
        />
        <div className="flex items-center gap-4">
          <div className="w-28 shrink-0">
            <RarityFrame rarity={rarity}>
              {imageUrl ? (
                <img src={imageUrl} alt="The item's image" className="size-full object-cover" />
              ) : (
                <span className="text-[13px] text-fg-subtle">No image</span>
              )}
            </RarityFrame>
          </div>
          <div className="flex min-w-0 flex-col items-start gap-2">
            <RarityLabel rarity={rarity} />
            <label
              htmlFor="item-image"
              className="inline-flex h-11 items-center rounded-xl border border-border-strong bg-surface px-4 text-[15px] font-semibold text-fg focus-within:border-secondary hover:bg-surface-2"
            >
              {imageUrl ? 'Replace the image' : 'Choose an image'}
              <input
                id="item-image"
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={(event) => setImage(event.target.files?.[0] ?? image)}
                className="sr-only"
              />
            </label>
            <p className="text-[13px] text-fg-subtle">PNG, JPEG or WebP, up to 10 MB. Shown as a square.</p>
          </div>
        </div>
      </form>
    </Sheet>
  )
}

/** An address for a file that is not uploaded yet, so it can be shown; given back to the browser when done. */
function useObjectUrl(file: File | null): string | null {
  const [url, setUrl] = useState<string | null>(null)
  useEffect(() => {
    if (!file) return
    const created = URL.createObjectURL(file)
    setUrl(created)
    return () => URL.revokeObjectURL(created)
  }, [file])
  return url
}
