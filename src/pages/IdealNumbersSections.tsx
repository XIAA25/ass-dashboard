import { counted } from '../achievements/words'
import { NumberField, Section } from '../components/ui'
import {
  aboutPulls,
  pullsToGetAll,
  rarestIndex,
  type IdealNumbers,
  type RarityOdds,
} from '../gacha/completion'

/** Under the list of rarities: what its ideal numbers are based on, and how long getting every item takes. */
export function IdealNumbersSections({
  rarities,
  ideal,
  planned,
  onPlan,
}: {
  rarities: (RarityOdds & { name: string })[]
  ideal: IdealNumbers
  /** As typed. */
  planned: string
  onPlan: (planned: string) => void
}) {
  const rarest = rarestIndex(rarities)
  const now = pullsToGetAll(
    rarities,
    rarities.map((rarity) => rarity.items),
  )
  const withIdeal = pullsToGetAll(rarities, ideal.items)

  return (
    <>
      <Section title="Ideal numbers">
        <p role="status" className="text-sm text-fg-subtle">
          {basisWords(rarities, ideal)}
        </p>
        {rarest !== null && (
          <div className="mt-4">
            <NumberField
              id="rarities-planned"
              label={`Planned items in ${rarities[rarest].name}`}
              unit="items"
              hint="1 to 999, only to try out: it isn’t saved"
              min={1}
              max={999}
              placeholder="none"
              value={planned}
              onChange={(event) => onPlan(event.target.value)}
            />
          </div>
        )}
      </Section>
      <Section title="Pulls to get every item">
        <dl className="flex flex-col gap-2 text-[15px]">
          <Total label="With the items there are now" pulls={now} />
          <Total label="With the ideal numbers" pulls={withIdeal} />
        </dl>
      </Section>
    </>
  )
}

function Total({ label, pulls }: { label: string; pulls: number | null }) {
  return (
    <div className="flex justify-between gap-6">
      <dt>{label}</dt>
      <dd className="shrink-0 tabular-nums">{pulls === null ? '–' : aboutPulls(pulls)}</dd>
    </div>
  )
}

function basisWords(rarities: { name: string; items: number }[], { basis }: IdealNumbers): string {
  if (!basis) return 'They follow from the rarest rarity with an item. Add one, or plan a number.'
  const items = counted(basis.items, 'item', 'items')
  return `Every rarity then takes as long to complete as ${rarities[basis.index].name} with ${items}: ${aboutPulls(basis.pulls)} pulls.`
}
