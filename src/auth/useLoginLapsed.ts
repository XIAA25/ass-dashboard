import { useQueryClient } from '@tanstack/react-query'
import { useEffect } from 'react'
import { useNavigate } from 'react-router'
import { isUnauthorized } from '../api/errors'
import { forgetUser } from '../api/queryClient'

/**
 * Back to the login screen when a screen's polling says the login lapsed and could not be refreshed, or the player was
 * banned.
 */
export function useLoginLapsed(error: unknown): void {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  useEffect(() => {
    if (isUnauthorized(error)) {
      forgetUser(queryClient)
      navigate('/login', { replace: true })
    }
  }, [error, queryClient, navigate])
}
