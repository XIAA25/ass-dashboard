import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useBranding } from '../api/branding'
import { toUserMessage } from '../api/errors'
import { isAdmin, type Gift, type PasswordResetCode, type User } from '../api/types'
import { banUser, createPasswordResetCode, rememberUser } from '../api/users'
import { Button, ErrorMessage, Sheet } from '../components/ui'
import { DEFAULT_BRANDING } from '../theme/branding'
import { GiveSheet } from './GiveSheet'

/** One account, for the admin: giving something for the gacha, a reset code for a forgotten password, and banning (DESIGN.md, Admin pages). */
export function PlayerSheet({ user, onClose }: { user: User; onClose: () => void }) {
  const [resetCode, setResetCode] = useState<PasswordResetCode | null>(null)
  const [confirmingBan, setConfirmingBan] = useState(false)
  const [giving, setGiving] = useState<Gift['kind'] | null>(null)
  const { currencyName } = useBranding().data ?? DEFAULT_BRANDING
  const queryClient = useQueryClient()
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

  async function handleBan() {
    setBusy(true)
    setError(null)
    try {
      const banned = await banUser(user.id)
      onClose()
      rememberUser(queryClient, banned)
    } catch (failure) {
      setError(failure)
      setBusy(false)
    }
  }

  if (giving) return <GiveSheet user={user} kind={giving} onClose={onClose} />

  // Not for someone with the meta-game off: they have no gacha to use it in.
  const giveButtons = user.metaGameOptIn && (
    <>
      <Button variant="secondary" size="lg" disabled={busy} onClick={() => setGiving('COINS')}>
        Give {currencyName}
      </Button>
      <Button variant="secondary" size="lg" disabled={busy} onClick={() => setGiving('FREE_PULLS')}>
        Give free pulls
      </Button>
      <Button variant="secondary" size="lg" disabled={busy} onClick={() => setGiving('CREATIONS')}>
        Give creations
      </Button>
    </>
  )

  if (isAdmin(user)) {
    return (
      <Sheet title={user.username} subtitle="Admin" onClose={onClose} footer={giveButtons}>
        <p className="pb-4 text-[15px] text-fg-muted">
          An admin’s password can’t be changed here: it’s the one in the installation’s .env file. An admin
          can’t be banned either.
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
          <p className="rounded-lg bg-surface-2 py-5 text-center font-mono text-[28px] font-medium tracking-wider select-all">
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

  if (confirmingBan) {
    return (
      <Sheet
        title={user.username}
        onClose={onClose}
        footer={
          <>
            {error !== null && <ErrorMessage>{toUserMessage(error)}</ErrorMessage>}
            <Button key="ban" variant="danger" size="lg" disabled={busy} onClick={() => void handleBan()}>
              Ban {user.username}
            </Button>
            {/* The focus goes to the harmless choice. */}
            <Button key="cancel" variant="ghost" size="lg" autoFocus onClick={() => setConfirmingBan(false)}>
              Cancel
            </Button>
          </>
        }
      >
        <p className="pb-2 text-[15px]">
          Ban {user.username}? They leave every queue, a play they’re in ends, and they’re logged out until
          you unban them.
        </p>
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
          {giveButtons}
          <Button
            key="ask"
            variant="danger"
            size="lg"
            disabled={busy}
            onClick={() => {
              setError(null)
              setConfirmingBan(true)
            }}
          >
            Ban this player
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
