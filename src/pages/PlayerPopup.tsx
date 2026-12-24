import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useBranding } from '../api/branding'
import { toUserMessage } from '../api/errors'
import { isAdmin, type Gift, type PasswordResetCode, type User } from '../api/types'
import { banUser, createPasswordResetCode, rememberUser } from '../api/users'
import { ChoiceRow, ErrorMessage, Popup, Question } from '../components/ui'
import { DEFAULT_BRANDING } from '../theme/branding'
import { GivePopup } from './GivePopup'

/**
 * One account, for the admin (DESIGN.md, Lists to manage): giving something for the gacha, a reset code for a forgotten
 * password, and banning. Each step takes the place of the choices.
 */
export function PlayerPopup({ user, onClose }: { user: User; onClose: () => void }) {
  const [step, setStep] = useState<Gift['kind'] | 'BAN' | null>(null)
  const [resetCode, setResetCode] = useState<PasswordResetCode | null>(null)
  const { currencyName } = useBranding().data ?? DEFAULT_BRANDING
  const queryClient = useQueryClient()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<unknown>(null)
  const admin = isAdmin(user)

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

  if (resetCode) return <ResetCodePopup user={user} resetCode={resetCode} onClose={onClose} />

  if (step === 'BAN') {
    return (
      <Question
        title={`Ban ${user.username}?`}
        danger
        confirm={`Ban ${user.username}`}
        busy={busy}
        error={error !== null && <ErrorMessage>{toUserMessage(error)}</ErrorMessage>}
        onConfirm={() => void handleBan()}
        onCancel={() => {
          setStep(null)
          setError(null)
        }}
      >
        They leave every queue, a play they’re in ends, and they’re logged out until you unban them.
      </Question>
    )
  }

  if (step) return <GivePopup user={user} kind={step} onClose={onClose} />

  return (
    <Popup title={user.username} detail={admin && 'Admin'} onClose={onClose}>
      <div className="mt-3 flex flex-col">
        {/* Not for someone with the meta-game off: they have no gacha to use it in. */}
        {user.metaGameOptIn && (
          <>
            <ChoiceRow further disabled={busy} onSelect={() => setStep('COINS')}>
              Give {currencyName}
            </ChoiceRow>
            <ChoiceRow further disabled={busy} onSelect={() => setStep('FREE_PULLS')}>
              Give free pulls
            </ChoiceRow>
            <ChoiceRow further disabled={busy} onSelect={() => setStep('CREATIONS')}>
              Give creations
            </ChoiceRow>
          </>
        )}
        {!admin && (
          <>
            <ChoiceRow further disabled={busy} onSelect={() => void handleCreate()}>
              Create a password reset code
            </ChoiceRow>
            <div className="mt-3.5">
              <ChoiceRow danger disabled={busy} onSelect={() => setStep('BAN')}>
                Ban this player
              </ChoiceRow>
            </div>
          </>
        )}
      </div>
      {admin && (
        <p className="mt-3 text-[13px] leading-normal text-fg-subtle">
          An admin’s password is the one in the installation’s .env file, and an admin can’t be banned.
        </p>
      )}
      {error !== null && (
        <div className="mt-3">
          <ErrorMessage>{toUserMessage(error)}</ErrorMessage>
        </div>
      )}
    </Popup>
  )
}

function ResetCodePopup({
  user,
  resetCode,
  onClose,
}: {
  user: User
  resetCode: PasswordResetCode
  onClose: () => void
}) {
  const until = new Date(resetCode.expiresAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  return (
    <Popup title={`Reset code for ${user.username}`} detail={`Works once, until ${until}`} onClose={onClose}>
      {/* One tap selects all of it. No copy button: browsers only allow those over HTTPS, not on a home network. */}
      <p
        data-testid="reset-code"
        className="mt-5 text-[34px] leading-tight tracking-[0.02em] tabular-nums select-all"
      >
        {resetCode.code}
      </p>
      <p className="mt-4 text-[15px] leading-[1.55] text-fg-muted">
        Send it to {user.username} privately: whoever has it can take over the account. They enter it under
        “Forgot your password?” on the login page.
      </p>
      <p className="mt-3 text-[13px] leading-normal text-fg-subtle">
        You can’t see it again after closing this. A code you created earlier no longer works.
      </p>
    </Popup>
  )
}
