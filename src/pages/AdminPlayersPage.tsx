import { useState } from 'react'
import { toUserMessage } from '../api/errors'
import { isAdmin } from '../api/types'
import { useUsers } from '../api/users'
import { Card, ErrorMessage, ListRow, Spinner, TextField } from '../components/ui'
import { PlayerSheet } from './PlayerSheet'

/** The admin's list of accounts (DESIGN.md, Admin pages): find someone, then help them from their sheet. */
export function AdminPlayersPage() {
  const users = useUsers()
  const [search, setSearch] = useState('')
  const [openId, setOpenId] = useState<number | null>(null)

  const wanted = search.trim().toLowerCase()
  const matches = (users.data ?? []).filter((user) => user.username.toLowerCase().includes(wanted))
  const open = users.data?.find((user) => user.id === openId)

  return (
    <div className="flex max-w-[720px] flex-col gap-5">
      <div className="flex flex-col gap-1">
        <h1 className="text-[28px] font-bold">Players</h1>
        <p className="text-[15px] text-fg-muted">
          Everyone with an account. Open one to help with a password.
        </p>
      </div>
      {users.isPending ? (
        <Spinner />
      ) : users.isError && !users.data ? (
        <ErrorMessage>{toUserMessage(users.error)}</ErrorMessage>
      ) : (
        <Card>
          <TextField
            id="player-search"
            label="Find a player"
            type="search"
            autoComplete="off"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          {matches.length === 0 ? (
            <p className="text-[15px] text-fg-subtle">No player has that name.</p>
          ) : (
            <ul aria-label="Players" className="-mb-2 flex flex-col divide-y divide-border">
              {matches.map((user) => (
                <ListRow
                  key={user.id}
                  title={user.username}
                  detail={isAdmin(user) ? 'Admin' : 'Player'}
                  onSelect={() => setOpenId(user.id)}
                />
              ))}
            </ul>
          )}
        </Card>
      )}
      {open && <PlayerSheet user={open} onClose={() => setOpenId(null)} />}
    </div>
  )
}
