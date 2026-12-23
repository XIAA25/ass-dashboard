import { useState, type FormEvent } from 'react'
import { useBranding } from '../api/branding'
import { toUserMessage } from '../api/errors'
import { useRarities } from '../api/gacha'
import type { Gift, User } from '../api/types'
import { giveCoins, giveCreations, giveFreePulls } from '../api/users'
import { Button, ErrorMessage, NumberField, SelectField, Sheet } from '../components/ui'
import { giftWords } from '../gacha/gifts'
import { DEFAULT_BRANDING } from '../theme/branding'

const FORM_ID = 'give-form'

const MAX: Record<Gift['kind'], number> = { COINS: 1_000_000, FREE_PULLS: 1000, CREATIONS: 100 }

const HINT: Record<Gift['kind'], string> = {
  COINS: 'They get it at once.',
  FREE_PULLS: 'They are used before their own money.',
  CREATIONS: 'Each one lets them add an item. Too many waiting, and they can’t pull until they use some.',
}

/** The admin gives a player something for the gacha (DESIGN.md, Admin pages). The button says exactly what. */
export function GiveSheet({ user, kind, onClose }: { user: User; kind: Gift['kind']; onClose: () => void }) {
  const { currencyName } = useBranding().data ?? DEFAULT_BRANDING
  const rarities = useRarities()
  const [amount, setAmount] = useState('')
  const [chosenRarityId, setChosenRarityId] = useState<number | null>(null)
  const [given, setGiven] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<unknown>(null)

  const rarity = rarities.data?.find((one) => one.id === chosenRarityId) ?? rarities.data?.at(0)
  const count = /^\d+$/.test(amount) ? Number(amount) : 0
  const valid = count >= 1 && count <= MAX[kind] && (kind !== 'CREATIONS' || rarity !== undefined)
  const gift = giftWords({ kind, amount: count, rarityName: rarity?.name ?? null }, currencyName)
  const what = { COINS: currencyName, FREE_PULLS: 'free pulls', CREATIONS: 'creations' }[kind]

  function give(): Promise<void> {
    if (kind === 'COINS') return giveCoins(user.id, count)
    if (kind === 'FREE_PULLS') return giveFreePulls(user.id, count)
    if (!rarity) throw new Error('The rarities are not loaded')
    return giveCreations(user.id, rarity.id, count)
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setBusy(true)
    setError(null)
    try {
      await give()
      setGiven(true)
    } catch (failure) {
      setError(failure)
      setBusy(false)
    }
  }

  if (given) {
    return (
      <Sheet
        title={`Give ${what} to ${user.username}`}
        onClose={onClose}
        footer={
          <Button size="lg" onClick={onClose}>
            Done
          </Button>
        }
      >
        <p role="status" className="pb-2 text-[15px]">
          {user.username} got {gift}. They see a notice about it.
        </p>
      </Sheet>
    )
  }

  return (
    <Sheet
      title={`Give ${what} to ${user.username}`}
      onClose={onClose}
      footer={
        <>
          {error !== null && <ErrorMessage>{toUserMessage(error)}</ErrorMessage>}
          <Button type="submit" form={FORM_ID} size="lg" disabled={busy || !valid}>
            {valid ? `Give ${gift}` : 'Give'}
          </Button>
        </>
      }
    >
      <form id={FORM_ID} onSubmit={handleSubmit} className="flex flex-col gap-5 pb-2">
        {kind === 'CREATIONS' &&
          (rarities.isError ? (
            <ErrorMessage>{toUserMessage(rarities.error)}</ErrorMessage>
          ) : (
            <SelectField
              id="give-rarity"
              label="Rarity"
              options={(rarities.data ?? []).map((one) => ({ value: String(one.id), label: one.name }))}
              value={rarity?.id ?? ''}
              onChange={(event) => setChosenRarityId(Number(event.target.value))}
            />
          ))}
        <NumberField
          id="give-amount"
          label="Amount"
          unit={what}
          hint={`1 to ${MAX[kind].toLocaleString()}. ${HINT[kind]} This can’t be undone.`}
          value={amount}
          min={1}
          max={MAX[kind]}
          required
          autoFocus
          onChange={(event) => setAmount(event.target.value)}
        />
      </form>
    </Sheet>
  )
}
