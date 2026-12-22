import { useState, type FormEvent } from 'react'
import { changePassword } from '../api/auth'
import { toUserMessage } from '../api/errors'
import { NewPasswordFields } from './NewPasswordFields'
import { Button, ErrorMessage, Sheet, TextField } from './ui'

const FORM_ID = 'change-password-form'

/** Anyone logged in changes their own password (DESIGN.md, Passwords). */
export function ChangePasswordSheet({ onClose }: { onClose: () => void }) {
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
      <Sheet
        title="Password changed"
        onClose={onClose}
        footer={
          <Button size="lg" onClick={onClose}>
            Close
          </Button>
        }
      >
        <p className="pb-2 text-[15px] text-fg-muted">Use the new one the next time you log in.</p>
      </Sheet>
    )
  }

  return (
    <Sheet
      title="Change my password"
      onClose={onClose}
      footer={
        <>
          {error !== null && <ErrorMessage>{toUserMessage(error)}</ErrorMessage>}
          <Button
            type="submit"
            form={FORM_ID}
            size="lg"
            disabled={busy || currentPassword === '' || newPassword === '' || newPassword !== repeated}
          >
            Change my password
          </Button>
        </>
      }
    >
      <form id={FORM_ID} onSubmit={handleSubmit} className="flex flex-col gap-4 pb-2">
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
      </form>
    </Sheet>
  )
}
