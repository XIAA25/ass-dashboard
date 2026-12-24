import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { achievementKeys, prestige } from '../api/achievements'
import { toUserMessage } from '../api/errors'
import { useMyGacha } from '../api/gacha'
import type { PrestigeProgress } from '../api/types'
import { Button, Section, ErrorMessage, ProgressBar, Sheet } from '../components/ui'

/** How far the player is towards a prestige, and the button to do it (DESIGN.md, Achievements). It asks first. */
export function PrestigeCard({
  progress,
  currencyName,
}: {
  progress: PrestigeProgress
  currencyName: string
}) {
  const queryClient = useQueryClient()
  const [confirming, setConfirming] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<unknown>(null)
  const { timesPrestiged, unlocksThisRun, threshold } = progress
  const possible = unlocksThisRun >= threshold
  // Fetched as soon as the button works, so the sheet opens with the bonus.
  const { data: gacha } = useMyGacha(possible)
  const reward = `${progress.reward.toLocaleString()} ${currencyName}`
  const words = possible
    ? `${unlocksThisRun} unlocked this run: you can prestige`
    : `${unlocksThisRun} of ${threshold} unlocked this run`

  function close() {
    setConfirming(false)
    setError(null)
  }

  async function handlePrestige() {
    setBusy(true)
    setError(null)
    try {
      queryClient.setQueryData(achievementKeys.mine, await prestige())
      close()
    } catch (failure) {
      setError(failure)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Section className="flex flex-col gap-3">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-lg font-medium">Prestige</h2>
        <span className="shrink-0 text-[13px] font-medium text-secondary-ink">+{reward}</span>
      </div>
      <div className="flex items-baseline justify-between gap-3 text-[13px] text-fg-subtle">
        <span className="min-w-0">{words}</span>
        {timesPrestiged > 0 && (
          <span className="shrink-0">
            Prestiged {timesPrestiged === 1 ? 'once' : `${timesPrestiged.toLocaleString()} times`}
          </span>
        )}
      </div>
      <ProgressBar label="Progress to a prestige" value={unlocksThisRun} max={threshold} text={words} />
      <p className="text-[13px] text-fg-muted">
        Achievements marked “this run” count. A prestige pays you and starts them over.
      </p>
      <Button disabled={!possible} onClick={() => setConfirming(true)}>
        Prestige
      </Button>
      {confirming && (
        <Sheet
          title="Prestige now?"
          onClose={close}
          footer={
            <>
              {error !== null && <ErrorMessage>{toUserMessage(error)}</ErrorMessage>}
              <Button size="lg" disabled={busy} onClick={() => void handlePrestige()}>
                Prestige for {reward}
              </Button>
              <Button variant="ghost" disabled={busy} onClick={close}>
                Not yet
              </Button>
            </>
          }
        >
          <div className="flex flex-col gap-3 pb-2 text-[15px] text-fg-muted">
            <p>
              The achievements marked “this run” start over at zero. You can unlock them, and get paid for
              them, again.
            </p>
            {gacha && gacha.nextBonusPercent > gacha.bonusPercent && (
              <p className="font-medium text-secondary-ink">
                From then on, your duplicates in the gacha pay {gacha.nextBonusPercent.toLocaleString()}% more
                {gacha.bonusPercent > 0 && ` instead of ${gacha.bonusPercent.toLocaleString()}%`}.
              </p>
            )}
            <p>Your permanent achievements and your {currencyName} stay. This can’t be undone.</p>
          </div>
        </Sheet>
      )}
    </Section>
  )
}
