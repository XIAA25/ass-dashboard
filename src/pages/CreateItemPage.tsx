import { useQueryClient } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router'
import { useMe } from '../api/auth'
import { toUserMessage } from '../api/errors'
import { gachaKeys, saveCreation, useItemNameCheck, useMyGacha } from '../api/gacha'
import type { RarityProgress } from '../api/types'
import {
  BareTextArea,
  BareTitleField,
  Button,
  ErrorMessage,
  Page,
  PictureField,
  RarityLabel,
  Spinner,
} from '../components/ui'
import { PictureSuggestions } from '../gacha/PictureSuggestions'
import { cutOut } from '../lib/crop'
import { useChosenPicture } from '../lib/useChosenPicture'
import { useDebounced } from '../lib/useDebounced'

const BACK = { to: '/gacha', label: 'Gacha' }

/** Uses one waiting creation (DESIGN.md, Create an item). Leaving it without saving keeps the creation. */
export function CreateItemPage() {
  const rarityId = Number(useParams().rarityId)
  const gacha = useMyGacha(useMe().data?.metaGameOptIn ?? false)
  // The last creation is used up as soon as it is saved: stay until the gacha page opens.
  const [saved, setSaved] = useState(false)

  if (gacha.isPending && gacha.isFetching) return <Spinner />
  if (gacha.isError && !gacha.data) {
    return (
      <Page back={BACK} width="wide">
        <ErrorMessage>{toUserMessage(gacha.error)}</ErrorMessage>
      </Page>
    )
  }
  const rarity = gacha.data?.rarities.find((candidate) => candidate.id === rarityId)
  if (!rarity || (rarity.waitingCreations === 0 && !saved)) return <Navigate to="/gacha" replace />
  return (
    <Page back={BACK} width="wide">
      <CreateItemForm rarity={rarity} onSaved={() => setSaved(true)} />
    </Page>
  )
}

/** The item itself is the form: everything is filled in where it will be shown. */
function CreateItemForm({ rarity, onSaved }: { rarity: RarityProgress; onSaved: () => void }) {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const { chosen, choose, adjust } = useChosenPicture()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<unknown>(null)

  const trimmedName = name.trim()
  const checkedName = useDebounced(trimmedName)
  const nameCheck = useItemNameCheck(checkedName)
  // Only an answer about the name as it is now. Without one, saving checks it again.
  const taken = checkedName === trimmedName ? nameCheck.data?.taken : undefined
  const complete = trimmedName !== '' && description.trim() !== '' && chosen !== null && taken !== true

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (!chosen) return
    setBusy(true)
    setError(null)
    try {
      const image = await cutOut(chosen.file, chosen.crop)
      const gacha = await saveCreation({ name, description, rarityId: rarity.id, image })
      onSaved()
      queryClient.setQueryData(gachaKeys.mine, gacha)
      void queryClient.invalidateQueries({ queryKey: gachaKeys.myItems })
      // An admin plays too, and may look at the admin's pages next.
      void queryClient.invalidateQueries({ queryKey: gachaKeys.rarities })
      void queryClient.invalidateQueries({ queryKey: gachaKeys.allItems })
      navigate('/gacha', { replace: true, state: { created: trimmedName } })
    } catch (failure) {
      setError(failure)
      setBusy(false)
    }
  }

  return (
    <form
      aria-label="Create an item"
      onSubmit={handleSubmit}
      className="flex flex-col gap-1 sm:mt-6 sm:flex-row sm:gap-14"
    >
      <div className="w-[230px] shrink-0 sm:w-[min(360px,42%)]">
        <PictureField rarity={rarity} chosen={chosen} onChoose={choose} onAdjust={adjust} />
      </div>
      <div className="min-w-0 flex-1 sm:pt-7">
        <h1 className="sr-only">Create an item</h1>
        <RarityLabel rarity={rarity} />
        <div className="mt-3.5">
          <BareTitleField
            aria-label="Name"
            placeholder="Name your item"
            value={name}
            maxLength={60}
            required
            aria-invalid={taken === true}
            aria-describedby="create-name-check"
            onChange={(event) => setName(event.target.value)}
          />
        </div>
        <p
          id="create-name-check"
          role="status"
          className={`mt-1 text-[13px] ${taken ? 'text-danger-ink' : 'text-fg-subtle'}`}
        >
          {taken === undefined
            ? 'Every item needs its own name.'
            : taken
              ? 'An item with this name already exists.'
              : 'This name is free.'}
        </p>
        <div className="mt-2">
          <PictureSuggestions name={checkedName} chosen={chosen?.file ?? null} onChoose={choose} />
        </div>
        <div className="mt-5">
          <BareTextArea
            aria-label="Description"
            placeholder="Tell its story"
            value={description}
            maxLength={500}
            required
            onChange={(event) => setDescription(event.target.value)}
          />
        </div>
        <div className="mt-6 flex flex-col items-start gap-3">
          {error !== null && <ErrorMessage>{toUserMessage(error)}</ErrorMessage>}
          <Button type="submit" disabled={busy || !complete}>
            Add it to the gacha
          </Button>
          <p className="text-[13px] leading-normal text-fg-subtle">
            It’s yours, and others can pull it right away. You can’t change it afterwards.
          </p>
        </div>
      </div>
    </form>
  )
}
