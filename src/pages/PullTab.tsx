import { useQueryClient } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { counted } from '../achievements/words'
import { achievementKeys } from '../api/achievements'
import { toUserMessage } from '../api/errors'
import { gachaKeys, pull } from '../api/gacha'
import type { PlayerGacha, PullOutcome, RarityProgress } from '../api/types'
import { BigNumber, Button, ChoiceRow, ErrorMessage, Popup, RarityLabel } from '../components/ui'
import { affordablePulls, costOf, PULLS_MAX } from '../gacha/pulls'
import { PullReveal } from './PullReveal'

const WHOLE_NUMBER = /^\d+$/

/** Pulling is one thing on one screen (DESIGN.md, Pull): how many, and the button that says the price. */
export function PullTab({ gacha, currencyName }: { gacha: PlayerGacha; currencyName: string }) {
  const queryClient = useQueryClient()
  const affordable = affordablePulls(gacha)
  const [typedCount, setTypedCount] = useState(() => String(Math.max(1, Math.min(10, affordable))))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<unknown>(null)
  const [outcome, setOutcome] = useState<PullOutcome | null>(null)

  const waiting = gacha.rarities.reduce((sum, rarity) => sum + rarity.waitingCreations, 0)
  const bankFull = waiting >= gacha.maxWaitingCreations
  const count = WHOLE_NUMBER.test(typedCount) ? Number(typedCount) : 0
  const cost = costOf(count, gacha)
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
    <div className="flex flex-col items-center pt-10 text-center sm:pt-[72px]">
      <form onSubmit={handleSubmit} noValidate className="flex max-w-full flex-col items-center">
        <BigNumber
          label="Number of pulls"
          value={typedCount}
          max={PULLS_MAX}
          onChange={setTypedCount}
          steps={{ less: 'One pull less', more: 'One pull more' }}
        />
        <div className="mt-[30px]">
          <Button type="submit" disabled={!possible(count)}>
            {count < 1
              ? 'Pull'
              : cost === 0
                ? 'Pull for free'
                : `Pull for ${cost.toLocaleString()} ${currencyName}`}
          </Button>
        </div>
      </form>
      <div className="mt-2">
        <Button variant="text" disabled={!possible(affordable)} onClick={() => void handlePull(affordable)}>
          {affordable === PULLS_MAX
            ? `or the most at once, ${counted(affordable, 'pull', 'pulls')}`
            : affordable > 0
              ? `or use everything, ${counted(affordable, 'pull', 'pulls')}`
              : 'or use everything'}
        </Button>
      </div>
      <PullHint
        gacha={gacha}
        currencyName={currencyName}
        count={count}
        affordable={affordable}
        waiting={waiting}
        bankFull={bankFull}
      />
      {error !== null && (
        <div className="mt-4">
          <ErrorMessage>{toUserMessage(error)}</ErrorMessage>
        </div>
      )}
      <WaitingCreations rarities={gacha.rarities} waiting={waiting} />
      {outcome && (
        <PullReveal outcome={outcome} currencyName={currencyName} onClose={() => setOutcome(null)} />
      )}
    </div>
  )
}

/** The one quiet line under the buttons: why they are disabled, or else what helps the player here. */
function PullHint({
  gacha: { freePulls, bonusPercent, maxWaitingCreations },
  currencyName,
  count,
  affordable,
  waiting,
  bankFull,
}: {
  gacha: PlayerGacha
  currencyName: string
  count: number
  affordable: number
  waiting: number
  bankFull: boolean
}) {
  const style = 'mt-2 max-w-md text-[13px] leading-normal text-balance'
  if (bankFull) {
    return (
      <p role="status" className={`${style} text-danger-ink`}>
        You have {waiting} creations waiting. You can pull again when you have fewer than{' '}
        {maxWaitingCreations}.
      </p>
    )
  }
  let text = ''
  if (count > PULLS_MAX) text = `At most ${PULLS_MAX.toLocaleString()} pulls at once.`
  else if (affordable === 0) text = `You can’t afford a pull yet. Playing earns you ${currencyName}.`
  else if (count > affordable) text = `You can afford ${counted(affordable, 'pull', 'pulls')}.`
  else {
    const helps = []
    if (freePulls > 0) {
      helps.push(`You have ${counted(freePulls, 'free pull', 'free pulls')}, used first.`)
    }
    if (bonusPercent > 0) {
      helps.push(`Your duplicates pay ${bonusPercent.toLocaleString()}% more, thanks to your prestiges.`)
    }
    text = helps.join(' ')
  }
  // Always there, so nothing below it moves while typing a number.
  return (
    <p role="status" className={`${style} min-h-5 text-fg-subtle`}>
      {text}
    </p>
  )
}

/** The creations the player may still use, as a sentence (DESIGN.md, Pull). */
function WaitingCreations({ rarities, waiting }: { rarities: RarityProgress[]; waiting: number }) {
  const created: unknown = useLocation().state?.created
  const navigate = useNavigate()
  const [choosing, setChoosing] = useState(false)
  // The rarest first.
  const withCreations = rarities.filter((rarity) => rarity.waitingCreations > 0).reverse()
  const [first] = withCreations
  const link =
    'inline-flex h-11 items-center rounded-md text-[15px] text-fg underline underline-offset-4 decoration-1'

  return (
    <div className="mt-12 text-[15px] text-fg-muted sm:mt-[72px]">
      {typeof created === 'string' && (
        <p role="status" className="mb-3">
          {created} is in the gacha now, and in your items.
        </p>
      )}
      {first && (
        <section aria-label="Waiting creations">
          <p className="leading-8">
            {withCreations.length > 1 ? (
              <>
                You found {waiting} creations:{' '}
                {withCreations.map((rarity, index) => (
                  <span key={rarity.id} className="whitespace-nowrap">
                    {rarity.waitingCreations} <RarityLabel rarity={rarity} />
                    {index < withCreations.length - 1 ? ', ' : '.'}
                  </span>
                ))}
              </>
            ) : (
              <>
                You found {waiting === 1 ? 'a' : waiting} <RarityLabel rarity={first} />{' '}
                {waiting === 1 ? 'creation' : 'creations'}.
              </>
            )}
          </p>
          {withCreations.length > 1 ? (
            <button type="button" onClick={() => setChoosing(true)} className={link}>
              Make your own item
            </button>
          ) : (
            <Link to={`/gacha/create/${first.id}`} className={link}>
              Make your own item
            </Link>
          )}
        </section>
      )}
      {choosing && (
        <Popup title="Which one first?" onClose={() => setChoosing(false)}>
          <ul className="mt-3">
            {withCreations.map((rarity) => (
              <li key={rarity.id}>
                <ChoiceRow
                  further
                  value={`${rarity.waitingCreations} waiting`}
                  onSelect={() => navigate(`/gacha/create/${rarity.id}`)}
                >
                  <RarityLabel rarity={rarity} />
                </ChoiceRow>
              </li>
            ))}
          </ul>
        </Popup>
      )}
    </div>
  )
}
