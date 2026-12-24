import { useQuery } from '@tanstack/react-query'
import { apiJson } from './client'
import type { Branding } from './types'

export const brandingKeys = {
  branding: ['branding'] as const,
}

/** Public: the login screen needs it before anyone is logged in. */
export function useBranding() {
  return useQuery<Branding>({
    queryKey: brandingKeys.branding,
    queryFn: () => apiJson<Branding>('/branding'),
    staleTime: 5 * 60_000,
  })
}

export function updateBranding(
  name: string,
  primaryColor: string,
  secondaryColor: string,
  currencyName: string,
): Promise<Branding> {
  return apiJson<Branding>('/admin/branding', {
    method: 'PUT',
    json: { name, primaryColor, secondaryColor, currencyName },
  })
}

/** Where players open the dashboard, for the QR code; empty removes it. */
export function updatePlayerAddress(playerAddress: string): Promise<Branding> {
  return apiJson<Branding>('/admin/branding/player-address', { method: 'PUT', json: { playerAddress } })
}

export function uploadLogo(file: File): Promise<Branding> {
  const formData = new FormData()
  formData.append('file', file)
  return apiJson<Branding>('/admin/branding/logo', { method: 'PUT', formData })
}

export function removeLogo(): Promise<Branding> {
  return apiJson<Branding>('/admin/branding/logo', { method: 'DELETE' })
}
