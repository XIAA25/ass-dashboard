/**
 * How the backend's failures are represented, and worded for a user. Centralised so every screen says the
 * same thing for the same failure.
 *
 * The backend answers errors as RFC 9457 problem details: `{"status": 409, "detail": "..."}`. Its `detail` is
 * written for players to read ("You are already in this queue"), so screens show it as is.
 */

export interface ProblemDetail {
  status?: number
  title?: string
  detail?: string
}

export class ApiError extends Error {
  readonly status: number
  /** The backend's own sentence, when it sent one. */
  readonly detail: string | undefined

  constructor(status: number, problem: ProblemDetail | undefined, fallback: string) {
    super(problem?.detail ?? fallback)
    this.name = 'ApiError'
    this.status = status
    this.detail = problem?.detail
  }
}

/** A request that never reached the server: backend down, wrong address, phone off the Wi-Fi. */
export class NetworkError extends Error {
  constructor(cause: unknown) {
    super('Could not reach the server')
    this.name = 'NetworkError'
    this.cause = cause
  }
}

export function toUserMessage(error: unknown): string {
  if (error instanceof NetworkError) {
    return 'Could not reach the server. Check that you are on the arcade Wi-Fi, then try again.'
  }
  if (!(error instanceof ApiError)) {
    return 'Something went wrong.'
  }
  switch (error.status) {
    case 401:
      return error.detail ?? 'You are not logged in.'
    case 403:
      return 'Only an admin can do that.'
    case 404:
      return error.detail ?? 'Not found.'
    case 413:
      return error.detail ?? 'The file is too large.'
    default:
      if (error.status >= 500) {
        return 'The server ran into an unexpected problem. The details are in the server log.'
      }
      return error.detail ?? 'Something went wrong.'
  }
}

export function isUnauthorized(error: unknown): boolean {
  return error instanceof ApiError && error.status === 401
}

/** Only failures that a second attempt could fix. A 4xx is a settled answer. */
export function isRetryable(error: unknown): boolean {
  if (error instanceof NetworkError) return true
  return error instanceof ApiError && error.status >= 500
}
