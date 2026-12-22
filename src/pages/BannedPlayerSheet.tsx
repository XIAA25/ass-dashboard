import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { toUserMessage } from '../api/errors'
import type { BannedUser } from '../api/types'
import { rememberUser, unbanUser } from '../api/users'
import { Button, ErrorMessage, Sheet } from '../components/ui'
import { bannedOn } from './bannedOn'

/** A banned account, for the admin: the only thing to do is lifting the ban (DESIGN.md, Admin pages). */
export function BannedPlayerSheet({ user, onClose }: { user: BannedUser; onClose: () => void }) {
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
    <Sheet
      title={user.username}
      subtitle={bannedOn(user)}
      onClose={onClose}
      footer={
        <>
          {error !== null && <ErrorMessage>{toUserMessage(error)}</ErrorMessage>}
          <Button size="lg" disabled={busy} onClick={() => void handleUnban()}>
            Unban
          </Button>
        </>
      }
    >
      <p className="pb-2 text-[15px] text-fg-muted">
        They can’t log in or be added to a queue. Their past plays are kept. After an unban they log in with
        the same password, and join the queues again themselves.
      </p>
    </Sheet>
  )
}
