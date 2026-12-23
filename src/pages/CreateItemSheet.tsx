import { useQueryClient } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { toUserMessage } from '../api/errors'
import { gachaKeys, saveCreation, useItemNameCheck } from '../api/gacha'
import type { RarityProgress } from '../api/types'
import {
  Button,
  ErrorMessage,
  ImageFileButton,
  RarityFrame,
  RarityLabel,
  Sheet,
  TextArea,
  TextField,
} from '../components/ui'
import { useDebounced } from '../lib/useDebounced'
import { useObjectUrl } from '../lib/useObjectUrl'

const FORM_ID = 'create-item-form'

/** Uses one waiting creation (DESIGN.md, Gacha). Closing it without saving keeps the creation. */
export function CreateItemSheet({
  rarity,
  onCreated,
  onClose,
}: {
  rarity: RarityProgress
  onCreated: (name: string) => void
  onClose: () => void
}) {
  const queryClient = useQueryClient()
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [image, setImage] = useState<File | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<unknown>(null)
  const imageUrl = useObjectUrl(image)

  const trimmedName = name.trim()
  const checkedName = useDebounced(trimmedName)
  const nameCheck = useItemNameCheck(checkedName)
  // Only an answer about the name as it is now. Without one, saving checks it again.
  const taken = checkedName === trimmedName ? nameCheck.data?.taken : undefined
  const complete = trimmedName !== '' && description.trim() !== '' && image !== null && taken !== true

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (!image) return
    setBusy(true)
    setError(null)
    try {
      const gacha = await saveCreation({ name, description, rarityId: rarity.id, image })
      queryClient.setQueryData(gachaKeys.mine, gacha)
      void queryClient.invalidateQueries({ queryKey: gachaKeys.myItems })
      // An admin plays too, and may look at the admin's pages next.
      void queryClient.invalidateQueries({ queryKey: gachaKeys.rarities })
      void queryClient.invalidateQueries({ queryKey: gachaKeys.allItems })
      onCreated(trimmedName)
    } catch (failure) {
      setError(failure)
      setBusy(false)
    }
  }

  return (
    <Sheet
      title="Create an item"
      subtitle={`It uses one of your ${rarity.name} creations.`}
      onClose={onClose}
      footer={
        <>
          {error !== null && <ErrorMessage>{toUserMessage(error)}</ErrorMessage>}
          <p className="text-center text-[13px] text-fg-muted">
            It is in the gacha at once, and yours. You can’t change or delete it afterwards.
          </p>
          <Button type="submit" form={FORM_ID} size="lg" disabled={busy || !complete}>
            Add it to the gacha
          </Button>
        </>
      }
    >
      <form id={FORM_ID} onSubmit={handleSubmit} className="flex flex-col gap-5 pb-2">
        <section aria-label="Preview" className="flex flex-col items-center gap-2 text-center">
          <div className="w-36">
            <RarityFrame rarity={rarity}>
              {imageUrl ? (
                <img src={imageUrl} alt="The item's image" className="size-full object-cover" />
              ) : (
                <span className="text-[13px] text-fg-subtle">No image</span>
              )}
            </RarityFrame>
          </div>
          <RarityLabel rarity={rarity} />
          <p className="max-w-full font-semibold break-words">{trimmedName || 'Your item'}</p>
        </section>
        <div className="flex flex-col gap-1.5">
          <TextField
            id="create-name"
            label="Name"
            value={name}
            maxLength={60}
            required
            autoComplete="off"
            aria-invalid={taken === true}
            aria-describedby="create-name-check"
            onChange={(event) => setName(event.target.value)}
          />
          <p
            id="create-name-check"
            role="status"
            className={`text-[13px] ${taken ? 'text-danger-ink' : 'text-fg-subtle'}`}
          >
            {taken === undefined
              ? 'Every item needs its own name.'
              : taken
                ? 'An item with this name already exists.'
                : 'This name is free.'}
          </p>
        </div>
        <TextArea
          id="create-description"
          label="Description"
          value={description}
          maxLength={500}
          required
          onChange={(event) => setDescription(event.target.value)}
        />
        <div className="flex flex-col items-start gap-2">
          <ImageFileButton chosen={image !== null} onChoose={setImage} />
        </div>
      </form>
    </Sheet>
  )
}
