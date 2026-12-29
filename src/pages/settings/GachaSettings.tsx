import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useBranding } from '../../api/branding'
import { toUserMessage } from '../../api/errors'
import { gachaKeys, updateGachaSettings, useGachaSettings } from '../../api/gacha'
import type { GachaSettings as GachaSettingsData } from '../../api/types'
import { ErrorMessage, NumberField, Spinner, SwitchField } from '../../components/ui'
import { SettingsForm } from './SettingsForm'
import { SettingsNote } from './SettingsNote'
import { DEFAULT_BRANDING } from '../../theme/branding'

const WHOLE_NUMBER = /^\d+$/

const average = (coins: number) => coins.toLocaleString(undefined, { maximumFractionDigits: 1 })

/** What pulling costs and gives back. The rarities and their chances are under Items. */
export function GachaSettings() {
  const settings = useGachaSettings()
  if (settings.isPending) return <Spinner />
  if (settings.isError) return <ErrorMessage>{toUserMessage(settings.error)}</ErrorMessage>
  return <GachaSettingsForm saved={settings.data} />
}

function GachaSettingsForm({ saved }: { saved: GachaSettingsData }) {
  const queryClient = useQueryClient()
  const { currencyName } = useBranding().data ?? DEFAULT_BRANDING
  // As typed since the last save; null: the saved value.
  const [typedPrice, setTypedPrice] = useState<string | null>(null)
  const [typedLimit, setTypedLimit] = useState<string | null>(null)
  const [typedBonus, setTypedBonus] = useState<string | null>(null)
  const [typedPrestiges, setTypedPrestiges] = useState<string | null>(null)
  const [switchedNsfw, setSwitchedNsfw] = useState<boolean | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<unknown>(null)
  const [savedMessage, setSavedMessage] = useState(false)
  const price = typedPrice ?? String(saved.pullPrice)
  const limit = typedLimit ?? String(saved.maxWaitingCreations)
  const bonus = typedBonus ?? String(saved.prestigeBonusPercent)
  const prestiges = typedPrestiges ?? String(saved.maxBonusPrestiges)
  const nsfw = switchedNsfw ?? saved.nsfwPicturesAllowed
  const complete = [price, limit, bonus, prestiges].every((value) => WHOLE_NUMBER.test(value))
  const highestBonus =
    WHOLE_NUMBER.test(bonus) && WHOLE_NUMBER.test(prestiges) ? Number(bonus) * Number(prestiges) : 0
  const highestReturn = saved.averageDuplicateReturn * (1 + highestBonus / 100)
  const paysForItself = WHOLE_NUMBER.test(price) && highestReturn >= Number(price)

  async function handleSave() {
    setBusy(true)
    setError(null)
    setSavedMessage(false)
    try {
      const updated = await updateGachaSettings({
        pullPrice: Number(price),
        maxWaitingCreations: Number(limit),
        prestigeBonusPercent: Number(bonus),
        maxBonusPrestiges: Number(prestiges),
        nsfwPicturesAllowed: nsfw,
      })
      queryClient.setQueryData(gachaKeys.settings, updated)
      void queryClient.invalidateQueries({ queryKey: gachaKeys.mine })
      // Found with the setting as it was.
      queryClient.removeQueries({ queryKey: gachaKeys.allPictureSuggestions })
      setTypedPrice(null)
      setTypedLimit(null)
      setTypedBonus(null)
      setTypedPrestiges(null)
      setSwitchedNsfw(null)
      setSavedMessage(true)
    } catch (failure) {
      setError(failure)
    } finally {
      setBusy(false)
    }
  }

  return (
    <SettingsForm
      disabled={busy || !complete}
      error={error}
      saved={savedMessage && 'Saved.'}
      onSave={handleSave}
    >
      <NumberField
        id="settings-pullPrice"
        label="Price of a pull"
        unit={currencyName}
        hint="1 to 1,000,000"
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
        hint="0 to 100"
        explanation="Added to what a player’s duplicates pay."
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
        hint={`0 to 1000, so at most ${highestBonus.toLocaleString()}%`}
        explanation="More prestiges add no bonus."
        min={0}
        max={1000}
        required
        value={prestiges}
        onChange={(event) => {
          setTypedPrestiges(event.target.value)
          setSavedMessage(false)
        }}
      />
      <SettingsNote warning={paysForItself}>
        A player who has every item gets back {average(saved.averageDuplicateReturn)} {currencyName} per pull
        on average
        {highestBonus > 0 && `, and ${average(highestReturn)} with the highest prestige bonus`}.
        {paysForItself &&
          ` ${saved.averageDuplicateReturn >= Number(price) ? 'Pulling' : 'With that bonus, pulling'} costs them nothing. Raise the price, or lower the bonus or what duplicates pay.`}
      </SettingsNote>
      <NumberField
        id="settings-maxWaitingCreations"
        label="Limit on waiting creations"
        unit="creations"
        hint="1 to 1000"
        explanation="With this many or more waiting, a player can’t pull. One big pull may go past it."
        min={1}
        max={1000}
        required
        value={limit}
        onChange={(event) => {
          setTypedLimit(event.target.value)
          setSavedMessage(false)
        }}
      />
      <SwitchField
        label="Allow NSFW pictures"
        hint={
          nsfw
            ? 'Suggestions for new items can include nudity and other explicit pictures. Everyone can pull these items.'
            : 'The search keeps explicit pictures out of the suggestions as well as it can.'
        }
        checked={nsfw}
        disabled={busy}
        onChange={(allowed) => {
          setSwitchedNsfw(allowed)
          setSavedMessage(false)
        }}
      />
    </SettingsForm>
  )
}
