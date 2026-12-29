import { useQueryClient } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { toUserMessage } from '../api/errors'
import { deleteItem, gachaKeys, saveItem } from '../api/gacha'
import type { AdminItem, Rarity } from '../api/types'
import {
  Button,
  ErrorMessage,
  PictureField,
  Popup,
  Question,
  SelectField,
  TextArea,
  TextField,
} from '../components/ui'
import { PictureSuggestions } from '../gacha/PictureSuggestions'
import { cutOut } from '../lib/crop'
import { useChosenPicture } from '../lib/useChosenPicture'
import { useDebounced } from '../lib/useDebounced'

/** Adds an item, or edits or deletes one (DESIGN.md, Lists to manage). */
export function EditItemPopup({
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
  const { chosen, choose, adjust } = useChosenPicture()
  const [confirming, setConfirming] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<unknown>(null)

  const settledName = useDebounced(name.trim())
  // An item that keeps its name has its picture already.
  const searchedName = settledName === item?.name ? '' : settledName

  const rarity = rarities.find((candidate) => candidate.id === chosenRarityId) ?? rarities[0]
  const complete = name.trim() !== '' && description.trim() !== '' && (chosen !== null || item !== null)

  async function run(action: () => Promise<unknown>) {
    setBusy(true)
    setError(null)
    try {
      await action()
      // Awaited, so the page already shows the change when the popup closes.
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
    void run(async () => {
      const image = chosen && (await cutOut(chosen.file, chosen.crop))
      await saveItem(item?.id ?? null, { name, description, rarityId: chosenRarityId, image })
    })
  }

  if (item && confirming) {
    return (
      <Question
        title={`Delete ${item.name}?`}
        danger
        confirm="Delete it"
        busy={busy}
        error={error !== null && <ErrorMessage>{toUserMessage(error)}</ErrorMessage>}
        onConfirm={() => void run(() => deleteItem(item.id))}
        onCancel={() => setConfirming(false)}
      >
        It disappears for everyone, also for players who have it. They get nothing back. This can’t be undone.
      </Question>
    )
  }

  return (
    <Popup
      title={item ? item.name : 'Add an item'}
      detail={item && (item.author ? `Created by ${item.author}` : 'Edit this item')}
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-[22px]">
        <div className="w-[230px] max-w-full">
          <PictureField
            rarity={rarity}
            chosen={chosen}
            currentUrl={item?.imageUrl}
            onChoose={choose}
            onAdjust={adjust}
          />
        </div>
        <div>
          <TextField
            id="item-name"
            label="Name"
            hint="Every item needs its own name, in any rarity."
            value={name}
            maxLength={60}
            required
            autoComplete="off"
            data-autofocus
            onChange={(event) => setName(event.target.value)}
          />
          <PictureSuggestions name={searchedName} chosen={chosen?.file ?? null} onChoose={choose} />
        </div>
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
        {error !== null && <ErrorMessage>{toUserMessage(error)}</ErrorMessage>}
        <div className="flex flex-wrap items-center gap-x-[22px] gap-y-2">
          <Button type="submit" disabled={busy || !complete}>
            {item ? 'Save' : 'Add the item'}
          </Button>
          {item && (
            <Button type="button" variant="danger" disabled={busy} onClick={() => setConfirming(true)}>
              Delete
            </Button>
          )}
        </div>
      </form>
    </Popup>
  )
}
