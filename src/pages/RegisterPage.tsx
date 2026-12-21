import { useQueryClient } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate } from 'react-router'
import { authKeys, register, useMe } from '../api/auth'
import { toUserMessage } from '../api/errors'
import { Button, ErrorMessage, TextField } from '../components/ui'
import { AuthLayout } from './AuthLayout'

export function RegisterPage() {
  const me = useMe()
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [metaGameOptIn, setMetaGameOptIn] = useState(true)
  const [error, setError] = useState<unknown>(null)
  const [submitting, setSubmitting] = useState(false)

  if (me.data) return <Navigate to="/" replace />

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setSubmitting(true)
    setError(null)
    try {
      // Registering also logs in: the backend sets the login cookies.
      queryClient.setQueryData(authKeys.me, await register(username, password, metaGameOptIn))
      navigate('/', { replace: true })
    } catch (failure) {
      setError(failure)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthLayout title="Create an account">
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        {/* The rules are the backend's (it checks them again): 3-32 letters, digits, _ . - */}
        <TextField
          id="username"
          label="Username"
          autoComplete="username"
          value={username}
          onChange={(event) => setUsername(event.target.value)}
          minLength={3}
          maxLength={32}
          pattern="[A-Za-z0-9_.\-]+"
          title="3 to 32 letters, digits, _ . or -"
          required
        />
        <TextField
          id="password"
          label="Password (at least 8 characters)"
          type="password"
          autoComplete="new-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          minLength={8}
          required
        />
        <label htmlFor="metaGameOptIn" className="flex items-start gap-2 text-sm text-zinc-700">
          <input
            id="metaGameOptIn"
            type="checkbox"
            checked={metaGameOptIn}
            onChange={(event) => setMetaGameOptIn(event.target.checked)}
            className="mt-0.5 size-4 accent-brand"
          />
          <span>Take part in the gacha and the achievements</span>
        </label>
        {error !== null && <ErrorMessage>{toUserMessage(error)}</ErrorMessage>}
        <Button type="submit" disabled={submitting}>
          {submitting ? 'Creating your account…' : 'Create account'}
        </Button>
        <p className="text-center text-sm text-zinc-600">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-brand-strong underline">
            Log in
          </Link>
        </p>
      </form>
    </AuthLayout>
  )
}
