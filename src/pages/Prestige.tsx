import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { achievementKeys, prestige } from '../api/achievements'
import { toUserMessage } from '../api/errors'
import { useMyGacha } from '../api/gacha'
import type { PrestigeProgress } from '../api/types'
import { Button, ErrorMessage, Popup, ProgressRing, Question } from '../components/ui'

/** How far the player is towards a prestige, and the button to do it (DESIGN.md, Achievements). It asks first. */
export function Prestige({ progress, currencyName }: { progress: PrestigeProgress; currencyName: string }) {
  const queryClient = useQueryClient()
  const [popup, setPopup] = useState<'question' | 'history' | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<unknown>(null)
  const { timesPrestiged, unlocksThisRun, threshold } = progress
  const possible = unlocksThisRun >= threshold
  // Fetched as soon as the button is there, so the question opens with the bonus.
  const { data: gacha } = useMyGacha(possible)
  const reward = `${progress.reward.toLocaleString()} ${currencyName}`

  function close() {
    setPopup(null)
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
    <section aria-label="Prestige" className="flex items-center gap-5 sm:gap-7">
      <button
        type="button"
        aria-label={`${unlocksThisRun} of ${threshold} unlocked this run`}
        onClick={() => setPopup('history')}
        className="shrink-0 rounded-full"
      >
        <ProgressRing fraction={threshold > 0 ? unlocksThisRun / threshold : 1} size={100}>
          <span className="text-[26px] tracking-[-0.03em] text-fg">
            {unlocksThisRun}
            <span className="text-sm tracking-normal text-fg-subtle"> / {threshold}</span>
          </span>
        </ProgressRing>
      </button>
      <div className="min-w-0 flex-1">
        <h2 className="text-xl leading-[1.3]">
          {possible ? 'You can prestige' : `${threshold - unlocksThisRun} more to prestige`}
        </h2>
        <p className="mt-1 text-[13px] leading-normal text-fg-subtle">
          It pays {reward} and starts this run over.
        </p>
        {possible && (
          <div className="mt-3">
            <Button onClick={() => setPopup('question')}>Prestige</Button>
          </div>
        )}
      </div>
      {popup === 'history' && (
        <Popup title={timesWords(timesPrestiged)} onClose={close}>
          <p className="mt-2.5 text-[15px] leading-[1.55] text-fg-muted">
            Everything you unlock under “This run” counts. With {threshold} you can prestige: it pays you, and
            that run starts over.
          </p>
        </Popup>
      )}
      {popup === 'question' && (
        <Question
          title="Prestige now?"
          confirm="Prestige"
          cancel="Not yet"
          busy={busy}
          error={error !== null && <ErrorMessage>{toUserMessage(error)}</ErrorMessage>}
          onConfirm={() => void handlePrestige()}
          onCancel={close}
        >
          You get {reward}. Everything under “This run” starts over at zero, and you can unlock it again. Your
          permanent achievements and your {currencyName} stay.
          {gacha && gacha.nextBonusPercent > gacha.bonusPercent && (
            <>
              {' '}
              From then on, your duplicates in the gacha pay {gacha.nextBonusPercent.toLocaleString()}% more
              {gacha.bonusPercent > 0 && ` instead of ${gacha.bonusPercent.toLocaleString()}%`}.
            </>
          )}{' '}
          This can’t be undone.
        </Question>
      )}
    </section>
  )
}

function timesWords(times: number): string {
  if (times === 0) return 'You haven’t prestiged yet'
  return times === 1 ? 'You prestiged once' : `You prestiged ${times.toLocaleString()} times`
}
