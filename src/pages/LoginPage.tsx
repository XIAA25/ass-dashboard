import { useQueryClient } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router'
import { authKeys, login, useMe } from '../api/auth'
import { toUserMessage } from '../api/errors'
import { Button, ErrorMessage, TextField } from '../components/ui'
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
    <AuthLayout title="Log in">
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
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
        <Button type="submit" size="lg" disabled={submitting}>
          {submitting ? 'Logging in…' : 'Log in'}
        </Button>
        <p className="text-center text-[13px]">
          <Link to="/forgot-password" className="font-semibold text-secondary-ink hover:underline">
            Forgot your password?
          </Link>
        </p>
        <p className="text-center text-[13px] text-fg-subtle">
          New here?{' '}
          <Link to="/register" className="font-semibold text-secondary-ink hover:underline">
            Create an account
          </Link>
        </p>
      </form>
    </AuthLayout>
  )
}
