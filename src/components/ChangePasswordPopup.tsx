import { useState, type FormEvent } from 'react'
import { changePassword } from '../api/auth'
import { toUserMessage } from '../api/errors'
import { NewPasswordFields } from './NewPasswordFields'
import { Button, ErrorMessage, Popup, TextField } from './ui'

const FORM_ID = 'change-password-form'

/** A player changes their own password (DESIGN.md, Log in, register, reset a password). */
export function ChangePasswordPopup({ onClose }: { onClose: () => void }) {
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [repeated, setRepeated] = useState('')
  const [busy, setBusy] = useState(false)
  const [changed, setChanged] = useState(false)
  const [error, setError] = useState<unknown>(null)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setBusy(true)
    setError(null)
    try {
      await changePassword(currentPassword, newPassword)
      setChanged(true)
    } catch (failure) {
      setError(failure)
    } finally {
      setBusy(false)
    }
  }

  if (changed) {
    return (
      <Popup title="Password changed" onClose={onClose}>
        <p className="mt-2.5 text-[15px] text-fg-muted">Use the new one the next time you log in.</p>
      </Popup>
    )
  }

  return (
    <Popup
      title="Change my password"
      onClose={onClose}
      actions={
        <Button
          type="submit"
          form={FORM_ID}
          disabled={busy || currentPassword === '' || newPassword === '' || newPassword !== repeated}
        >
          Change it
        </Button>
      }
    >
      <form id={FORM_ID} onSubmit={handleSubmit} className="mt-6 flex flex-col gap-5">
        <TextField
          id="current-password"
          label="Current password"
          type="password"
          autoComplete="current-password"
          hint="Forgot it? Ask the admin for a reset code, then log out and choose “Forgot your password?”."
          value={currentPassword}
          onChange={(event) => setCurrentPassword(event.target.value)}
          required
        />
        <NewPasswordFields
          password={newPassword}
          repeated={repeated}
          onPasswordChange={setNewPassword}
          onRepeatedChange={setRepeated}
        />
        {error !== null && <ErrorMessage>{toUserMessage(error)}</ErrorMessage>}
      </form>
    </Popup>
  )
}
