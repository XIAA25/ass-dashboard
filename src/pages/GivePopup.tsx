import { useState, type FormEvent } from 'react'
import { useBranding } from '../api/branding'
import { toUserMessage } from '../api/errors'
import { useRarities } from '../api/gacha'
import type { Gift, User } from '../api/types'
import { giveCoins, giveCreations, giveFreePulls } from '../api/users'
import { BigNumber, Button, ErrorMessage, Popup, SelectField } from '../components/ui'
import { giftWords } from '../gacha/gifts'
import { DEFAULT_BRANDING } from '../theme/branding'

const MAX: Record<Gift['kind'], number> = { COINS: 1_000_000, FREE_PULLS: 1000, CREATIONS: 100 }

/** What the field starts with: a modest gift, that is right more often than an empty field. */
const FIRST: Record<Gift['kind'], string> = { COINS: '100', FREE_PULLS: '1', CREATIONS: '1' }

/** The admin gives a player something for the gacha (DESIGN.md, Lists to manage). The button says exactly what. */
export function GivePopup({ user, kind, onClose }: { user: User; kind: Gift['kind']; onClose: () => void }) {
  const { currencyName } = useBranding().data ?? DEFAULT_BRANDING
  const rarities = useRarities()
  const [amount, setAmount] = useState(FIRST[kind])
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
      <Popup title={`${user.username} got ${gift}`} onClose={onClose}>
        <p className="mt-2.5 text-[15px] text-fg-muted">They see a notice about it.</p>
      </Popup>
    )
  }

  return (
    <Popup title={`Give ${what} to ${user.username}`} onClose={onClose}>
      <form onSubmit={handleSubmit} className="mt-5 flex flex-col gap-6">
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
        <div className="text-center">
          <BigNumber small label="Amount" value={amount} max={MAX[kind]} onChange={setAmount} />
          <p className="mt-2 text-[13px] text-fg-subtle">
            {what}, up to {MAX[kind].toLocaleString()}
          </p>
        </div>
        {kind === 'CREATIONS' && (
          <p className="text-[13px] leading-normal text-fg-subtle">
            Each one lets them add an item. With too many waiting, they can’t pull until they use some.
          </p>
        )}
        {error !== null && <ErrorMessage>{toUserMessage(error)}</ErrorMessage>}
        <div className="flex flex-wrap items-center gap-x-[22px] gap-y-2">
          <Button type="submit" disabled={busy || !valid}>
            {valid ? `Give ${gift}` : 'Give'}
          </Button>
          <span className="text-[13px] text-fg-subtle">This can’t be undone.</span>
        </div>
      </form>
    </Popup>
  )
}
