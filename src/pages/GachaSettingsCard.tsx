import { useQueryClient } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { useBranding } from '../api/branding'
import { toUserMessage } from '../api/errors'
import { gachaKeys, updateGachaSettings, useGachaSettings } from '../api/gacha'
import type { GachaSettings } from '../api/types'
import { Button, Card, ErrorMessage, NumberField, Spinner } from '../components/ui'
import { DEFAULT_BRANDING } from '../theme/branding'

const WHOLE_NUMBER = /^\d+$/

const average = (coins: number) => coins.toLocaleString(undefined, { maximumFractionDigits: 1 })

export function GachaSettingsCard() {
  const settings = useGachaSettings()
  if (settings.isPending) return <Spinner />
  if (settings.isError) return <ErrorMessage>{toUserMessage(settings.error)}</ErrorMessage>
  return <GachaSettingsForm saved={settings.data} />
}

function GachaSettingsForm({ saved }: { saved: GachaSettings }) {
  const queryClient = useQueryClient()
  const { currencyName } = useBranding().data ?? DEFAULT_BRANDING
  // As typed since the last save; null: the saved value.
  const [typedPrice, setTypedPrice] = useState<string | null>(null)
  const [typedLimit, setTypedLimit] = useState<string | null>(null)
  const [typedBonus, setTypedBonus] = useState<string | null>(null)
  const [typedPrestiges, setTypedPrestiges] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<unknown>(null)
  const [savedMessage, setSavedMessage] = useState(false)
  const price = typedPrice ?? String(saved.pullPrice)
  const limit = typedLimit ?? String(saved.maxWaitingCreations)
  const bonus = typedBonus ?? String(saved.prestigeBonusPercent)
  const prestiges = typedPrestiges ?? String(saved.maxBonusPrestiges)
  const complete = [price, limit, bonus, prestiges].every((value) => WHOLE_NUMBER.test(value))
  const highestBonus =
    WHOLE_NUMBER.test(bonus) && WHOLE_NUMBER.test(prestiges) ? Number(bonus) * Number(prestiges) : 0
  const highestReturn = saved.averageDuplicateReturn * (1 + highestBonus / 100)
  const paysForItself = WHOLE_NUMBER.test(price) && highestReturn >= Number(price)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setBusy(true)
    setError(null)
    setSavedMessage(false)
    try {
      const updated = await updateGachaSettings({
        pullPrice: Number(price),
        maxWaitingCreations: Number(limit),
        prestigeBonusPercent: Number(bonus),
        maxBonusPrestiges: Number(prestiges),
      })
      queryClient.setQueryData(gachaKeys.settings, updated)
      void queryClient.invalidateQueries({ queryKey: gachaKeys.mine })
      setTypedPrice(null)
      setTypedLimit(null)
      setTypedBonus(null)
      setTypedPrestiges(null)
      setSavedMessage(true)
    } catch (failure) {
      setError(failure)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card className="flex max-w-[560px] flex-col gap-5">
      <div className="flex flex-col gap-1">
        <h2 className="text-lg font-semibold">Gacha</h2>
        <p className="text-[13px] text-fg-muted">
          Changes apply from the next pull. The rarities and their chances are under Manage items.
        </p>
      </div>
      <form onSubmit={handleSubmit} className="flex flex-col gap-5">
        <NumberField
          id="settings-pullPrice"
          label="Price of a pull"
          unit={currencyName}
          hint="1 to 1,000,000."
          min={1}
          max={1_000_000}
          required
          value={price}
          onChange={(event) => {
            setTypedPrice(event.target.value)
            setSavedMessage(false)
          }}
        />
        <NumberField
          id="settings-prestigeBonusPercent"
          label="Bonus per prestige"
          unit="%"
          hint="0 to 100. Added to what a player's duplicates pay."
          min={0}
          max={100}
          required
          value={bonus}
          onChange={(event) => {
            setTypedBonus(event.target.value)
            setSavedMessage(false)
          }}
        />
        <NumberField
          id="settings-maxBonusPrestiges"
          label="Prestiges that count"
          unit="prestiges"
          hint={`0 to 1000. More prestiges add no bonus, so it stops at ${highestBonus.toLocaleString()}%.`}
          min={0}
          max={1000}
          required
          value={prestiges}
          onChange={(event) => {
            setTypedPrestiges(event.target.value)
            setSavedMessage(false)
          }}
        />
        <p
          className={`rounded-xl px-3 py-2.5 text-[13px] ${paysForItself ? 'bg-warning-soft text-fg' : 'bg-surface-2 text-fg-muted'}`}
        >
          A player who has every item gets back {average(saved.averageDuplicateReturn)} {currencyName} per
          pull on average
          {highestBonus > 0 && `, and ${average(highestReturn)} with the highest prestige bonus`}.
          {paysForItself &&
            ` ${saved.averageDuplicateReturn >= Number(price) ? 'Pulling' : 'With that bonus, pulling'} costs them nothing. Raise the price, or lower the bonus or what duplicates pay.`}
        </p>
        <NumberField
          id="settings-maxWaitingCreations"
          label="Limit on waiting creations"
          unit="creations"
          hint="1 to 1000. With this many or more waiting, a player can't pull. One big pull may go past it."
          min={1}
          max={1000}
          required
          value={limit}
          onChange={(event) => {
            setTypedLimit(event.target.value)
            setSavedMessage(false)
          }}
        />
        {error !== null && <ErrorMessage>{toUserMessage(error)}</ErrorMessage>}
        <Button type="submit" disabled={busy || !complete}>
          Save gacha settings
        </Button>
        {savedMessage && (
          <p role="status" className="text-[13px] font-medium text-fg-muted">
            Saved.
          </p>
        )}
      </form>
    </Card>
  )
}
