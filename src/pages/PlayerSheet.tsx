import { useState } from 'react'
import { toUserMessage } from '../api/errors'
import { isAdmin, type PasswordResetCode, type User } from '../api/types'
import { createPasswordResetCode } from '../api/users'
import { Button, ErrorMessage, Sheet } from '../components/ui'

/** One account, for the admin: a reset code for someone who forgot their password (DESIGN.md, Passwords). */
export function PlayerSheet({ user, onClose }: { user: User; onClose: () => void }) {
  const [resetCode, setResetCode] = useState<PasswordResetCode | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<unknown>(null)

  async function handleCreate() {
    setBusy(true)
    setError(null)
    try {
      setResetCode(await createPasswordResetCode(user.id))
    } catch (failure) {
      setError(failure)
    } finally {
      setBusy(false)
    }
  }

  if (isAdmin(user)) {
    return (
      <Sheet title={user.username} subtitle="Admin" onClose={onClose}>
        <p className="pb-4 text-[15px] text-fg-muted">
          An admin’s password can’t be changed here: it’s the one in the installation’s .env file.
        </p>
      </Sheet>
    )
  }

  if (resetCode) {
    const until = new Date(resetCode.expiresAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    return (
      <Sheet
        title={`Reset code for ${user.username}`}
        onClose={onClose}
        footer={
          <Button size="lg" onClick={onClose}>
            Done
          </Button>
        }
      >
        <div className="flex flex-col gap-4 pb-2">
          {/* One tap selects all of it. No copy button: browsers only allow those over HTTPS, not on a home network. */}
          <p className="rounded-xl bg-surface-2 py-5 text-center font-mono text-[28px] font-bold tracking-wider select-all">
            {resetCode.code}
          </p>
          <p className="text-[15px] text-fg-muted">
            Send it to {user.username} privately: whoever has it can take over the account. They enter it
            under “Forgot your password?” on the login page.
          </p>
          <p className="text-[13px] text-fg-subtle">
            Works once, until {until}. You can’t see it again after closing this, but you can create a new
            one.
          </p>
        </div>
      </Sheet>
    )
  }

  return (
    <Sheet
      title={user.username}
      onClose={onClose}
      footer={
        <>
          {error !== null && <ErrorMessage>{toUserMessage(error)}</ErrorMessage>}
          <Button size="lg" disabled={busy} onClick={() => void handleCreate()}>
            Create a reset code
          </Button>
        </>
      }
    >
      <p className="pb-2 text-[15px] text-fg-muted">
        Forgot their password? A reset code lets them choose a new one. Only create it when you’re sure it’s
        really them asking. A code you created earlier stops working.
      </p>
    </Sheet>
  )
}
