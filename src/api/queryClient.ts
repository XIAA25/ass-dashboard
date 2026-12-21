import { QueryClient } from '@tanstack/react-query'
import { isRetryable } from './errors'

/**
 * Query defaults. Reads are cheap and safe to repeat here (nothing is audited), so TanStack Query's
 * refetch-on-focus stays on: a phone coming back to the page shows fresh data at once.
 */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      // A 4xx is a settled answer; only a failure a second attempt could fix is retried.
      retry: (failureCount, error) => isRetryable(error) && failureCount < 2,
    },
    mutations: {
      retry: false,
    },
  },
})
