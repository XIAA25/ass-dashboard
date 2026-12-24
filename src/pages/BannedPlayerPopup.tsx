import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { toUserMessage } from '../api/errors'
import type { BannedUser } from '../api/types'
import { rememberUser, unbanUser } from '../api/users'
import { Button, ErrorMessage, Popup } from '../components/ui'
import { bannedSince } from './bannedSince'

/** A banned account, for the admin: the only thing to do is lifting the ban (DESIGN.md, Lists to manage). */
export function BannedPlayerPopup({ user, onClose }: { user: BannedUser; onClose: () => void }) {
  const queryClient = useQueryClient()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<unknown>(null)

  async function handleUnban() {
    setBusy(true)
    setError(null)
    try {
      rememberUser(queryClient, await unbanUser(user.id))
      onClose()
    } catch (failure) {
      setError(failure)
      setBusy(false)
    }
  }

  return (
    <Popup
      title={user.username}
      detail={`Banned ${bannedSince(user)}`}
      onClose={onClose}
      actions={
        <Button disabled={busy} onClick={() => void handleUnban()}>
          Unban
        </Button>
      }
    >
      <div className="mt-4 flex flex-col gap-3 text-[15px] leading-[1.55] text-fg-muted">
        <p>
          They can’t log in or be added to a queue. After an unban they log in with the same password, and
          join the queues again themselves.
        </p>
        {error !== null && <ErrorMessage>{toUserMessage(error)}</ErrorMessage>}
      </div>
    </Popup>
  )
}
