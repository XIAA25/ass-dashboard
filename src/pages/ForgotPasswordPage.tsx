import { useQueryClient } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { Navigate, useNavigate } from 'react-router'
import { authKeys, resetPassword, useMe } from '../api/auth'
import { toUserMessage } from '../api/errors'
import { NewPasswordFields } from '../components/NewPasswordFields'
import { Button, ErrorMessage, QuietLink, TextField } from '../components/ui'
import { AuthLayout } from './AuthLayout'

/** A player who forgot their password sets a new one with the code the admin gave them (DESIGN.md, Log in, register, reset a password). */
export function ForgotPasswordPage() {
  const me = useMe()
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const [username, setUsername] = useState('')
  const [code, setCode] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [repeated, setRepeated] = useState('')
  const [error, setError] = useState<unknown>(null)
  const [submitting, setSubmitting] = useState(false)

  if (me.data) return <Navigate to="/" replace />

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setSubmitting(true)
    setError(null)
    try {
      // Also logs in: the backend sets the login cookies.
      queryClient.setQueryData(authKeys.me, await resetPassword(username, code, newPassword))
      navigate('/', { replace: true })
    } catch (failure) {
      setError(failure)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthLayout title="Forgot your password?" links={<QuietLink to="/login">Back to log in</QuietLink>}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-[22px]">
        <p className="text-[15px] text-fg-muted">
          Ask the admin for a reset code, then choose a new password here.
        </p>
        <TextField
          id="username"
          label="Username"
          autoComplete="username"
          value={username}
          onChange={(event) => setUsername(event.target.value)}
          required
        />
        <TextField
          id="reset-code"
          label="Reset code"
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          placeholder="ABCD-2345"
          maxLength={20}
          value={code}
          onChange={(event) => setCode(event.target.value)}
          required
        />
        <NewPasswordFields
          password={newPassword}
          repeated={repeated}
          onPasswordChange={setNewPassword}
          onRepeatedChange={setRepeated}
        />
        {error !== null && <ErrorMessage>{toUserMessage(error)}</ErrorMessage>}
        <Button type="submit" disabled={submitting || newPassword !== repeated}>
          {submitting ? 'Saving…' : 'Save and log in'}
        </Button>
      </form>
    </AuthLayout>
  )
}
