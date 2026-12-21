import type { components } from './schema'

type Schemas = components['schemas']

/**
 * Makes every property of a generated DTO required.
 *
 * The generated types mark every field optional, because the backend's Java records produce no OpenAPI
 * `required` list, not because the fields can be missing. Only apply it to DTOs whose fields the backend always
 * fills; a field that really can be null keeps `| null` explicitly.
 */
type AllRequired<T> = { [K in keyof T]-?: NonNullable<T[K]> }

export type User = AllRequired<Schemas['UserDto']>

/** `logoUrl` is null when the arcade has no logo. */
export type Branding = AllRequired<Omit<Schemas['BrandingDto'], 'logoUrl'>> & { logoUrl: string | null }

export function isAdmin(user: User): boolean {
  return user.role === 'ADMIN'
}
