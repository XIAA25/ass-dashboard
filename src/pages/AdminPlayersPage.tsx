import { useState } from 'react'
import { counted } from '../achievements/words'
import { toUserMessage } from '../api/errors'
import { isAdmin, isBanned } from '../api/types'
import { useUsers } from '../api/users'
import { ErrorMessage, List, ListRow, Page, SearchField, Section, Spinner } from '../components/ui'
import { BannedPlayerPopup } from './BannedPlayerPopup'
import { bannedSince } from './bannedSince'
import { PlayerPopup } from './PlayerPopup'

/** The admin's list of accounts (DESIGN.md, Lists to manage): find someone, then help them from their popup. */
export function AdminPlayersPage() {
  const users = useUsers()
  const [search, setSearch] = useState('')
  const [openId, setOpenId] = useState<number | null>(null)

  const wanted = search.trim().toLowerCase()
  const matches = (users.data ?? []).filter((user) => user.username.toLowerCase().includes(wanted))
  const players = matches.filter((user) => !isBanned(user))
  const banned = matches.filter(isBanned)
  const open = users.data?.find((user) => user.id === openId)

  return (
    <Page title="Players" width="form">
      {users.isPending ? (
        <Spinner />
      ) : users.isError && !users.data ? (
        <ErrorMessage>{toUserMessage(users.error)}</ErrorMessage>
      ) : (
        <div className="-mt-3">
          <SearchField
            label="Find a player"
            placeholder={`Search ${counted(users.data.length, 'player', 'players')}`}
            value={search}
            onChange={setSearch}
          />
          {players.length === 0 ? (
            <p className="mt-3 text-[15px] text-fg-subtle">
              {banned.length > 0 ? 'Only a banned player has that name.' : 'No player has that name.'}
            </p>
          ) : (
            <List label="Players">
              {players.map((user) => (
                <ListRow
                  key={user.id}
                  title={user.username}
                  value={isAdmin(user) ? 'Admin' : undefined}
                  onSelect={() => setOpenId(user.id)}
                />
              ))}
            </List>
          )}
        </div>
      )}
      {banned.length > 0 && (
        <Section title="Banned">
          <List label="Banned">
            {banned.map((user) => (
              <ListRow
                key={user.id}
                title={user.username}
                value={bannedSince(user)}
                muted
                onSelect={() => setOpenId(user.id)}
              />
            ))}
          </List>
        </Section>
      )}
      {open &&
        (isBanned(open) ? (
          <BannedPlayerPopup user={open} onClose={() => setOpenId(null)} />
        ) : (
          <PlayerPopup user={open} onClose={() => setOpenId(null)} />
        ))}
    </Page>
  )
}
