import { useEffect } from 'react'
import { useBranding } from '../api/branding'
import { applyBranding } from './branding'

/** Applies the branding from the backend whenever it loads or changes. Renders nothing. */
export function BrandingSync() {
  const branding = useBranding().data
  useEffect(() => {
    if (branding) applyBranding(branding)
  }, [branding])
  return null
}
