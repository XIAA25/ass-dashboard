import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { achievementKeys, giveAchievement, useAchievementCandidates } from '../api/achievements'
import { useBranding } from '../api/branding'
import { toUserMessage } from '../api/errors'
import { isAdmin, type AchievementRule, type User } from '../api/types'
import { Button, ErrorMessage, ListRow, Sheet, Spinner, TextField } from '../components/ui'
import { DEFAULT_BRANDING } from '../theme/branding'

/**
 * Gives an achievement by hand (DESIGN.md, Admin pages): choose a player, then confirm, because it pays them and can't be
 * undone.
 */
export function GiveAchievementSheet({ rule, onClose }: { rule: AchievementRule; onClose: () => void }) {
  const candidates = useAchievementCandidates(rule.id)
  const [search, setSearch] = useState('')
  const [chosen, setChosen] = useState<User | null>(null)

  if (chosen) {
    return <ConfirmSheet rule={rule} player={chosen} onBack={() => setChosen(null)} onGiven={onClose} />
  }

  const wanted = search.trim().toLowerCase()
  const matches = (candidates.data ?? []).filter((user) => user.username.toLowerCase().includes(wanted))
  return (
    <Sheet
      title={`Give ${rule.name}`}
      subtitle="Not listed: players who have it, are banned or have the meta-game off."
      onClose={onClose}
    >
      {candidates.isError ? (
        <ErrorMessage>{toUserMessage(candidates.error)}</ErrorMessage>
      ) : candidates.isPending ? (
        <Spinner />
      ) : (
        <div className="flex flex-col gap-3 pb-4">
          <TextField
            id="candidate-search"
            label="Find a player"
            type="search"
            autoComplete="off"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          {matches.length === 0 ? (
            <p className="text-[15px] text-fg-subtle">Nobody to give it to.</p>
          ) : (
            <ul aria-label="Players" className="flex flex-col divide-y divide-border">
              {matches.map((user) => (
                <ListRow
                  key={user.id}
                  title={user.username}
                  detail={isAdmin(user) ? 'Admin' : 'Player'}
                  onSelect={() => setChosen(user)}
                />
              ))}
            </ul>
          )}
        </div>
      )}
    </Sheet>
  )
}

function ConfirmSheet({
  rule,
  player,
  onBack,
  onGiven,
}: {
  rule: AchievementRule
  player: User
  onBack: () => void
  onGiven: () => void
}) {
  const queryClient = useQueryClient()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<unknown>(null)
  const { currencyName } = useBranding().data ?? DEFAULT_BRANDING

  async function handleGive() {
    setBusy(true)
    setError(null)
    try {
      await giveAchievement(rule.id, player.id)
      // Somebody has it now, so what the form may still change is different.
      await queryClient.invalidateQueries({ queryKey: achievementKeys.rules })
      onGiven()
    } catch (failure) {
      setError(failure)
      setBusy(false)
    }
  }

  return (
    <Sheet
      title={`Give ${rule.name} to ${player.username}?`}
      onClose={onBack}
      footer={
        <>
          {error !== null && <ErrorMessage>{toUserMessage(error)}</ErrorMessage>}
          <Button size="lg" disabled={busy} onClick={() => void handleGive()}>
            Give it
          </Button>
          <Button variant="ghost" disabled={busy} onClick={onBack}>
            Choose someone else
          </Button>
        </>
      }
    >
      <p className="pb-2 text-[15px] text-fg-muted">
        They get {rule.levels[0].reward.toLocaleString()} {currencyName} at once and keep the achievement for
        good. This can’t be undone.
      </p>
    </Sheet>
  )
}
