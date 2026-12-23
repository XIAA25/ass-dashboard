import { useState, type FormEvent } from 'react'
import { useBranding } from '../api/branding'
import { toUserMessage } from '../api/errors'
import type { User } from '../api/types'
import { giveCoins } from '../api/users'
import { Button, ErrorMessage, NumberField, Sheet } from '../components/ui'
import { DEFAULT_BRANDING } from '../theme/branding'

const FORM_ID = 'give-coins-form'

/** The admin gives a player some of the arcade's currency (DESIGN.md, Admin pages). The button says how much to whom. */
export function GiveCoinsSheet({ user, onClose }: { user: User; onClose: () => void }) {
  const { currencyName } = useBranding().data ?? DEFAULT_BRANDING
  const [amount, setAmount] = useState('')
  const [given, setGiven] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<unknown>(null)

  const valid = /^\d+$/.test(amount) && Number(amount) > 0
  const money = `${Number(amount).toLocaleString()} ${currencyName}`

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setBusy(true)
    setError(null)
    try {
      await giveCoins(user.id, Number(amount))
      setGiven(true)
    } catch (failure) {
      setError(failure)
      setBusy(false)
    }
  }

  if (given) {
    return (
      <Sheet
        title={`Give ${currencyName} to ${user.username}`}
        onClose={onClose}
        footer={
          <Button size="lg" onClick={onClose}>
            Done
          </Button>
        }
      >
        <p role="status" className="pb-2 text-[15px]">
          {user.username} got {money}.
        </p>
      </Sheet>
    )
  }

  return (
    <Sheet
      title={`Give ${currencyName} to ${user.username}`}
      onClose={onClose}
      footer={
        <>
          {error !== null && <ErrorMessage>{toUserMessage(error)}</ErrorMessage>}
          <Button type="submit" form={FORM_ID} size="lg" disabled={busy || !valid}>
            {valid ? `Give ${money}` : 'Give'}
          </Button>
        </>
      }
    >
      <form id={FORM_ID} onSubmit={handleSubmit} className="pb-2">
        <NumberField
          id="give-coins-amount"
          label="Amount"
          unit={currencyName}
          hint="1 to 1,000,000. They get it at once. This can’t be undone."
          value={amount}
          min={1}
          max={1000000}
          required
          autoFocus
          onChange={(event) => setAmount(event.target.value)}
        />
      </form>
    </Sheet>
  )
}
