import { useQueryClient } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router'
import { authKeys, login, useMe } from '../api/auth'
import { toUserMessage } from '../api/errors'
import { Button, ErrorMessage, QuietLink, TextField } from '../components/ui'
import { AuthLayout } from './AuthLayout'

export function LoginPage() {
  const me = useMe()
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const from = (useLocation().state as { from?: string } | null)?.from ?? '/'
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<unknown>(null)
  const [submitting, setSubmitting] = useState(false)

  if (me.data) return <Navigate to={from} replace />

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setSubmitting(true)
    setError(null)
    try {
      queryClient.setQueryData(authKeys.me, await login(username, password))
      navigate(from, { replace: true })
    } catch (failure) {
      setError(failure)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthLayout
      links={
        <>
          <QuietLink to="/register">Create an account</QuietLink>
          <QuietLink to="/forgot-password">Forgot your password?</QuietLink>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-[22px]">
        <TextField
          id="username"
          label="Username"
          autoComplete="username"
          value={username}
          onChange={(event) => setUsername(event.target.value)}
          required
        />
        <TextField
          id="password"
          label="Password"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          required
        />
        {error !== null && <ErrorMessage>{toUserMessage(error)}</ErrorMessage>}
        <Button type="submit" disabled={submitting}>
          {submitting ? 'Logging in…' : 'Log in'}
        </Button>
      </form>
    </AuthLayout>
  )
}
