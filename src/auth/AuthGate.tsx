import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router'
import { useMe } from '../api/auth'
import { isUnauthorized, toUserMessage } from '../api/errors'
import { isAdmin } from '../api/types'
import { Button, ErrorMessage, Spinner } from '../components/ui'

/**
 * Renders its children only for a logged-in user, so screens behind it never check "is there a user yet".
 * Nobody logged in: off to the login screen, which comes back here afterwards.
 */
export function AuthGate({ children }: { children: ReactNode }) {
  const me = useMe()
  const location = useLocation()

  if (me.isPending) return <Spinner />
  if (me.isError) {
    if (isUnauthorized(me.error)) {
      return <Navigate to="/login" replace state={{ from: location.pathname }} />
    }
    return (
      <div className="mx-auto flex max-w-md flex-col gap-4 p-8">
        <ErrorMessage>{toUserMessage(me.error)}</ErrorMessage>
        <Button variant="secondary" onClick={() => me.refetch()}>
          Try again
        </Button>
      </div>
    )
  }
  return <>{children}</>
}

/** Admin screens. Hiding them is only for comfort: the backend refuses every admin action to players. */
export function AdminRoute({ children }: { children: ReactNode }) {
  const me = useMe()
  if (!me.data || !isAdmin(me.data)) return <Navigate to="/" replace />
  return <>{children}</>
}
