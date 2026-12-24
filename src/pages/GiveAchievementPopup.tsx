import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { achievementKeys, giveAchievement, useAchievementCandidates } from '../api/achievements'
import { useBranding } from '../api/branding'
import { toUserMessage } from '../api/errors'
import type { AchievementRule, User } from '../api/types'
import { ChoiceRow, ErrorMessage, Popup, Question, SearchField, Spinner } from '../components/ui'
import { DEFAULT_BRANDING } from '../theme/branding'

/**
 * Gives an achievement by hand (DESIGN.md, Lists to manage): choose a player, then confirm, because it pays them and can't be
 * undone.
 */
export function GiveAchievementPopup({ rule, onClose }: { rule: AchievementRule; onClose: () => void }) {
  const candidates = useAchievementCandidates(rule.id)
  const [search, setSearch] = useState('')
  const [chosen, setChosen] = useState<User | null>(null)

  if (chosen) {
    return <ConfirmGiving rule={rule} player={chosen} onBack={() => setChosen(null)} onGiven={onClose} />
  }

  const wanted = search.trim().toLowerCase()
  const matches = (candidates.data ?? []).filter((user) => user.username.toLowerCase().includes(wanted))
  return (
    <Popup
      title={`Give ${rule.name}`}
      detail="Not listed: players who have it, are banned or have the meta-game off."
      onClose={onClose}
    >
      <div className="mt-2">
        <SearchField label="Find a player" placeholder="Search" value={search} onChange={setSearch} />
      </div>
      {candidates.isError ? (
        <ErrorMessage>{toUserMessage(candidates.error)}</ErrorMessage>
      ) : candidates.isPending ? (
        <Spinner />
      ) : matches.length === 0 ? (
        <p className="py-2 text-[15px] text-fg-subtle">Nobody to give it to.</p>
      ) : (
        <ul aria-label="Players">
          {matches.map((user) => (
            <li key={user.id}>
              <ChoiceRow further onSelect={() => setChosen(user)}>
                {user.username}
              </ChoiceRow>
            </li>
          ))}
        </ul>
      )}
    </Popup>
  )
}

function ConfirmGiving({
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
    <Question
      title={`Give ${rule.name} to ${player.username}?`}
      confirm="Give it"
      cancel="Choose someone else"
      busy={busy}
      error={error !== null && <ErrorMessage>{toUserMessage(error)}</ErrorMessage>}
      onConfirm={() => void handleGive()}
      onCancel={onBack}
    >
      They get {rule.levels[0].reward.toLocaleString()} {currencyName} at once and keep the achievement for
      good. This can’t be undone.
    </Question>
  )
}
