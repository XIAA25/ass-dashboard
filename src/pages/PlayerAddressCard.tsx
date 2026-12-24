import { useQueryClient } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { brandingKeys, updatePlayerAddress, useBranding } from '../api/branding'
import { toUserMessage } from '../api/errors'
import { Button, Card, ErrorMessage, Spinner, TextField } from '../components/ui'

/** Where players open the dashboard, for the QR code. */
export function PlayerAddressCard() {
  const branding = useBranding()
  if (branding.isPending) return <Spinner />
  if (branding.isError) return <ErrorMessage>{toUserMessage(branding.error)}</ErrorMessage>
  return <PlayerAddressForm saved={branding.data.playerAddress ?? ''} />
}

function PlayerAddressForm({ saved }: { saved: string }) {
  const queryClient = useQueryClient()
  // As typed since the last save; null: the saved value.
  const [typed, setTyped] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<unknown>(null)
  const [savedMessage, setSavedMessage] = useState(false)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setBusy(true)
    setError(null)
    setSavedMessage(false)
    try {
      queryClient.setQueryData(brandingKeys.branding, await updatePlayerAddress(typed ?? saved))
      setTyped(null)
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
        <h2 className="text-lg font-semibold">Join by QR code</h2>
        <p className="text-[13px] text-fg-muted">
          Everyone finds the code in the account menu. Phones open the address it holds.
        </p>
      </div>
      <form onSubmit={handleSubmit} className="flex flex-col gap-5">
        <TextField
          id="settings-playerAddress"
          label="Address for phones"
          hint="This PC's address on the network, like http://192.168.1.20. Empty: the address the page with the code is open on."
          value={typed ?? saved}
          maxLength={200}
          autoCapitalize="none"
          autoComplete="off"
          spellCheck={false}
          onChange={(event) => {
            setTyped(event.target.value)
            setSavedMessage(false)
          }}
        />
        {error !== null && <ErrorMessage>{toUserMessage(error)}</ErrorMessage>}
        <Button type="submit" disabled={busy}>
          Save the address
        </Button>
        {savedMessage && (
          <p role="status" className="text-[13px] font-medium text-fg-muted">
            Saved. The code has it on the next visit.
          </p>
        )}
      </form>
    </Card>
  )
}
