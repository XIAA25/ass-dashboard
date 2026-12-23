import { useState } from 'react'
import { counted, progressSubject, unlockedWords } from '../achievements/words'
import { usePlayerProfile } from '../api/achievements'
import { toUserMessage } from '../api/errors'
import { usePlayerCollection } from '../api/gacha'
import type { UnlockedAchievement } from '../api/types'
import { ErrorMessage, RarityFrame, RarityLabel, Sheet, Spinner, TabButtons } from '../components/ui'

/** What another player has, opened from a leaderboard (DESIGN.md, Achievements). */
export function ProfileSheet({
  userId,
  username,
  startOnItems,
  onClose,
}: {
  userId: number
  username: string
  startOnItems: boolean
  onClose: () => void
}) {
  const profile = usePlayerProfile(userId).data
  const [tab, setTab] = useState<'achievements' | 'items'>(startOnItems ? 'items' : 'achievements')
  return (
    <Sheet
      title={username}
      subtitle={
        profile &&
        `${profile.permanentAchievements.toLocaleString()} permanent · ${counted(profile.timesPrestiged, 'prestige', 'prestiges')}`
      }
      onClose={onClose}
    >
      <div className="flex flex-col gap-4 pb-4">
        <TabButtons
          label="What to show"
          tabs={[
            { value: 'achievements', label: 'Achievements' },
            { value: 'items', label: 'Items' },
          ]}
          current={tab}
          onChange={setTab}
        />
        {tab === 'items' ? <Items userId={userId} /> : <Achievements userId={userId} />}
      </div>
    </Sheet>
  )
}

function Achievements({ userId }: { userId: number }) {
  const profile = usePlayerProfile(userId)
  if (profile.isPending) return <Spinner />
  if (profile.isError) return <ErrorMessage>{toUserMessage(profile.error)}</ErrorMessage>
  const { achievements, hiddenSecrets } = profile.data
  if (achievements.length + hiddenSecrets === 0) {
    return <p className="text-[15px] text-fg-subtle">Nothing unlocked at the moment.</p>
  }
  return (
    <ul aria-label="Unlocked achievements" className="flex flex-col divide-y divide-border">
      {achievements.map((achievement) => (
        <UnlockedRow key={`${achievement.ruleId}-${achievement.activityId}`} achievement={achievement} />
      ))}
      {Array.from({ length: hiddenSecrets }, (_, index) => (
        <li key={`secret-${index}`} className="py-3 text-[15px] font-semibold text-fg-subtle">
          Secret achievement
        </li>
      ))}
    </ul>
  )
}

function UnlockedRow({ achievement }: { achievement: UnlockedAchievement }) {
  return (
    <li className="flex flex-col gap-1 py-3">
      <div className="flex items-baseline justify-between gap-3">
        <span className="min-w-0 text-[15px] font-semibold text-fg">{achievement.name}</span>
        {achievement.secret && <span className="shrink-0 text-[13px] text-fg-subtle">Secret</span>}
      </div>
      <span className="text-[13px] text-fg-subtle">{progressSubject(achievement)}</span>
      <span className="text-[13px] text-fg-muted">
        {unlockedWords(achievement.statistic, achievement.levels)}
      </span>
    </li>
  )
}

/** Per rarity they have something of, the rarest first. */
function Items({ userId }: { userId: number }) {
  const collection = usePlayerCollection(userId)
  if (collection.isPending) return <Spinner />
  if (collection.isError) return <ErrorMessage>{toUserMessage(collection.error)}</ErrorMessage>
  const { rarities, items } = collection.data
  const theirs = rarities.filter((rarity) => rarity.owned > 0).reverse()
  if (theirs.length === 0) return <p className="text-[15px] text-fg-subtle">No items yet.</p>
  return theirs.map((rarity) => {
    const shared = items.filter((item) => item.rarityId === rarity.id)
    const hidden = rarity.owned - shared.length
    return (
      <section key={rarity.id} aria-label={rarity.name} className="flex flex-col gap-3">
        <h3 className="flex items-center gap-3">
          <RarityLabel rarity={rarity} />
          <span className="font-sans text-[13px] font-normal tracking-normal text-fg-subtle">
            {rarity.owned.toLocaleString()} of {rarity.items.toLocaleString()}
          </span>
        </h3>
        <ul className="grid grid-cols-3 gap-3">
          {shared.map((item) => (
            <li key={item.id} className="flex flex-col gap-2">
              <RarityFrame rarity={rarity}>
                <img src={item.imageUrl} alt="" loading="lazy" className="size-full object-cover" />
              </RarityFrame>
              <span className="line-clamp-2 px-1 text-[13px] font-semibold break-words">{item.name}</span>
            </li>
          ))}
          {hidden > 0 && (
            <li className="flex flex-col gap-2">
              <RarityFrame rarity={rarity}>
                <span className="text-xl font-semibold text-fg-muted">
                  {shared.length > 0 && '+'}
                  {hidden.toLocaleString()}
                </span>
              </RarityFrame>
              <span className="px-1 text-[13px] text-fg-subtle">
                You don’t have {hidden === 1 ? 'it' : 'them'}
              </span>
            </li>
          )}
        </ul>
      </section>
    )
  })
}
