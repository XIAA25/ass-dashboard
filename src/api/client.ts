import { ApiError, NetworkError, type ProblemDetail } from './errors'

/**
 * The whole HTTP layer. Hand-written and small on purpose; the *types* come from the backend's OpenAPI
 * document (`npm run api:types`), so they cannot drift from it.
 *
 * Authentication is two HttpOnly cookies set by the backend (ADR-006 in ass-orchestrator): the browser sends
 * them by itself, and this code never sees a token. The access cookie lasts 15 minutes; when a request comes
 * back 401, the client asks for a new pair once (`/api/authentication/refresh`, 30-day cookie) and retries.
 * A screen left open all evening therefore stays logged in.
 *
 * Relative URLs only: /api is served from the same origin as the app (nginx in production, the dev server's
 * proxy in development).
 */

const BASE = '/api'

interface RequestOptions {
  method?: string
  /** A JSON body. */
  json?: unknown
  /** A multipart body, for uploads. The browser sets the boundary, so no Content-Type is set here. */
  formData?: FormData
  /** Ends the request early, when its answer is no longer needed. */
  signal?: AbortSignal
}

async function send(path: string, options: RequestOptions): Promise<Response> {
  const headers: Record<string, string> = {}
  let body: BodyInit | undefined
  if (options.formData) {
    body = options.formData
  } else if (options.json !== undefined) {
    headers['Content-Type'] = 'application/json'
    body = JSON.stringify(options.json)
  }
  try {
    return await fetch(BASE + path, {
      method: options.method ?? 'GET',
      headers,
      body,
      credentials: 'same-origin',
      signal: options.signal,
    })
  } catch (cause) {
    // fetch only rejects when no response arrived at all; an HTTP error is a resolved promise.
    throw new NetworkError(cause)
  }
}

// One refresh at a time: when several requests fail with 401 together (polling screens), they all wait for
// the same refresh instead of each sending one.
let refreshing: Promise<boolean> | null = null

function refreshSession(): Promise<boolean> {
  refreshing ??= send('/authentication/refresh', { method: 'POST' })
    .then((response) => response.ok)
    .catch(() => false)
    .finally(() => {
      refreshing = null
    })
  return refreshing
}

async function parseProblem(response: Response): Promise<ProblemDetail | undefined> {
  try {
    const text = await response.text()
    return text ? (JSON.parse(text) as ProblemDetail) : undefined
  } catch {
    // A non-JSON body (a proxy error page): the status still says enough.
    return undefined
  }
}

async function request(path: string, options: RequestOptions = {}): Promise<Response> {
  let response = await send(path, options)
  // The authentication endpoints answer 401 for wrong credentials: refreshing would not help there.
  if (response.status === 401 && !path.startsWith('/authentication/') && (await refreshSession())) {
    response = await send(path, options)
  }
  if (!response.ok) {
    throw new ApiError(response.status, await parseProblem(response), response.statusText)
  }
  return response
}

/** A request whose response is JSON. */
export async function apiJson<T>(path: string, options?: RequestOptions): Promise<T> {
  const response = await request(path, options)
  return (await response.json()) as T
}

/** A request whose response is a file. */
export async function apiBlob(path: string, options?: RequestOptions): Promise<Blob> {
  const response = await request(path, options)
  return response.blob()
}

/** A request whose response body is not needed (for example the backend's 204s). */
export async function apiVoid(path: string, options?: RequestOptions): Promise<void> {
  await request(path, options)
}
