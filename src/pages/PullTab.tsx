import { useQueryClient } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { counted } from '../achievements/words'
import { achievementKeys } from '../api/achievements'
import { toUserMessage } from '../api/errors'
import { gachaKeys, pull } from '../api/gacha'
import type { PlayerGacha, PullOutcome } from '../api/types'
import { Button, Section, ErrorMessage, NumberField, RarityLabel } from '../components/ui'
import { affordablePulls, costOf, PULLS_MAX } from '../gacha/pulls'
import { CreateItemSheet } from './CreateItemSheet'
import { PullSheet } from './PullSheet'

const WHOLE_NUMBER = /^\d+$/

/** Pulling: once, a number of times, or as often as the player can afford. */
export function PullTab({ gacha, currencyName }: { gacha: PlayerGacha; currencyName: string }) {
  const queryClient = useQueryClient()
  const [typedCount, setTypedCount] = useState('10')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<unknown>(null)
  const [creatingRarityId, setCreatingRarityId] = useState<number | null>(null)
  const [createdName, setCreatedName] = useState<string | null>(null)
  const [outcome, setOutcome] = useState<PullOutcome | null>(null)

  const { freePulls, bonusPercent, pullPrice, maxWaitingCreations, rarities } = gacha
  const affordable = affordablePulls(gacha)
  const creatingRarity = rarities.find((rarity) => rarity.id === creatingRarityId)
  const waiting = rarities.reduce((sum, rarity) => sum + rarity.waitingCreations, 0)
  const bankFull = waiting >= maxWaitingCreations
  const count = WHOLE_NUMBER.test(typedCount) ? Number(typedCount) : 0
  const money = (amount: number) => `${amount.toLocaleString()} ${currencyName}`
  // "for 700 coins", or "for free" when free pulls cover them all.
  const forPrice = (pulls: number) => {
    const cost = costOf(pulls, gacha)
    return cost === 0 ? 'for free' : `for ${money(cost)}`
  }
  const possible = (pulls: number) => !busy && !bankFull && pulls >= 1 && pulls <= affordable

  async function handlePull(pulls: number) {
    setBusy(true)
    setError(null)
    try {
      const result = await pull(pulls)
      queryClient.setQueryData(gachaKeys.mine, result.gacha)
      void queryClient.invalidateQueries({ queryKey: gachaKeys.myItems })
      void queryClient.invalidateQueries({ queryKey: achievementKeys.mine })
      setOutcome(result)
    } catch (failure) {
      setError(failure)
      // What the page shows may be old: coins spent in another tab, a new price.
      void queryClient.invalidateQueries({ queryKey: gachaKeys.mine })
    } finally {
      setBusy(false)
    }
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    void handlePull(count)
  }

  return (
    <>
      <Section className="flex flex-col gap-5">
        <div className="flex flex-col gap-1">
          <h2 className="text-lg font-medium">Pull</h2>
          <p className="text-[13px] text-fg-muted">
            A pull costs {money(pullPrice)}. It gives an item, or a creation: the right to add an item of your
            own.
          </p>
          {freePulls > 0 && (
            <p className="text-[13px] font-medium text-secondary-ink">
              You have {counted(freePulls, 'free pull', 'free pulls')}.{' '}
              {freePulls === 1 ? 'It is' : 'They are'} used first.
            </p>
          )}
          {bonusPercent > 0 && (
            <p className="text-[13px] font-medium text-secondary-ink">
              Your duplicates pay {bonusPercent.toLocaleString()}% more, thanks to your prestiges.
            </p>
          )}
        </div>
        {bankFull ? (
          <p className="rounded-lg bg-warning-soft px-3 py-2.5 text-[13px] text-fg">
            You have {waiting} creations waiting. You can pull again when you have fewer than{' '}
            {maxWaitingCreations}.
          </p>
        ) : (
          affordable === 0 && (
            <p className="rounded-lg bg-surface-2 px-3 py-2.5 text-[13px] text-fg-muted">
              You can&apos;t afford a pull yet. Playing earns you {currencyName}.
            </p>
          )
        )}
        <Button size="lg" disabled={!possible(1)} onClick={() => void handlePull(1)}>
          Pull once {forPrice(1)}
        </Button>
        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          <NumberField
            id="pull-count"
            label="Or a number of times"
            unit={count === 1 ? 'pull' : 'pulls'}
            hint={`1 to ${PULLS_MAX.toLocaleString()} at once.`}
            min={1}
            max={PULLS_MAX}
            value={typedCount}
            onChange={(event) => setTypedCount(event.target.value)}
          />
          {!bankFull && count > affordable && count <= PULLS_MAX && affordable > 0 && (
            <p className="text-[13px] text-danger-ink">
              That costs {money(costOf(count, gacha))}. You can afford {affordable.toLocaleString()}.
            </p>
          )}
          <Button type="submit" variant="secondary" disabled={!possible(count)}>
            {count >= 1 && count <= PULLS_MAX ? `Pull ${count.toLocaleString()} ${forPrice(count)}` : 'Pull'}
          </Button>
        </form>
        <Button
          variant="secondary"
          disabled={!possible(affordable)}
          onClick={() => void handlePull(affordable)}
        >
          {affordable === 0
            ? 'Pull as many as I can'
            : `Pull as many as I can: ${affordable.toLocaleString()} ${forPrice(affordable)}`}
        </Button>
        {error !== null && <ErrorMessage>{toUserMessage(error)}</ErrorMessage>}
      </Section>

      <Section className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <h2 className="text-lg font-medium">Waiting creations</h2>
          <p className="text-[13px] text-fg-muted">
            {waiting} waiting. With {maxWaitingCreations} or more you can&apos;t pull. Each one lets you add
            an item of your own.
          </p>
        </div>
        {waiting > 0 && (
          <ul aria-label="Waiting creations" className="flex flex-col divide-y divide-border">
            {rarities
              .filter((rarity) => rarity.waitingCreations > 0)
              .reverse()
              .map((rarity) => (
                <li key={rarity.id} className="flex items-center justify-between gap-3 py-2.5">
                  <RarityLabel rarity={rarity} />
                  <span className="flex-1 text-[15px] font-medium">{rarity.waitingCreations}</span>
                  <Button
                    variant="secondary"
                    aria-label={`Create a new ${rarity.name} item`}
                    onClick={() => {
                      setCreatedName(null)
                      setCreatingRarityId(rarity.id)
                    }}
                  >
                    Create an item
                  </Button>
                </li>
              ))}
          </ul>
        )}
        {createdName !== null && (
          <p role="status" className="text-[13px] font-medium text-fg-muted">
            {createdName} is in the gacha now, and in your items.
          </p>
        )}
      </Section>
      {creatingRarity && (
        <CreateItemSheet
          rarity={creatingRarity}
          onCreated={(name) => {
            setCreatingRarityId(null)
            setCreatedName(name)
          }}
          onClose={() => setCreatingRarityId(null)}
        />
      )}
      {outcome && (
        <PullSheet outcome={outcome} currencyName={currencyName} onClose={() => setOutcome(null)} />
      )}
    </>
  )
}
