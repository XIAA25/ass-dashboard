import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { brandingKeys, updatePlayerAddress, useBranding } from '../../api/branding'
import { toUserMessage } from '../../api/errors'
import { ErrorMessage, Spinner, TextField } from '../../components/ui'
import { SettingsForm } from './SettingsForm'

/** Where players open the dashboard, for the QR code. */
export function PlayerAddress() {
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

  async function handleSave() {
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
    <SettingsForm
      disabled={busy}
      error={error}
      saved={savedMessage && 'Saved. The code has it on the next visit.'}
      onSave={handleSave}
    >
      <TextField
        id="settings-playerAddress"
        label="Address for phones"
        hint="This PC’s address on the network, like http://192.168.1.20. Empty: the address the page with the code is open on."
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
    </SettingsForm>
  )
}
