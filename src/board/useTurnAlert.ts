import { useEffect } from 'react'
import { useBranding } from '../api/branding'
import { DEFAULT_BRANDING } from '../theme/branding'

/**
 * Vibrates once for each new offer (identified by activity and deadline) where the phone supports it, and
 * alternates the tab title between "Your turn!" and the arcade's name while the offer lasts. The title is restored
 * when it ends.
 */
export function useTurnAlert(offerKey: string | null, activityName: string | null) {
  const arcadeName = (useBranding().data ?? DEFAULT_BRANDING).name

  useEffect(() => {
    if (offerKey && 'vibrate' in navigator) navigator.vibrate([200, 100, 200])
  }, [offerKey])

  useEffect(() => {
    if (!offerKey) return
    let flash = true
    document.title = `Your turn! · ${activityName}`
    const id = window.setInterval(() => {
      flash = !flash
      document.title = flash ? `Your turn! · ${activityName}` : arcadeName
    }, 1000)
    return () => {
      window.clearInterval(id)
      document.title = arcadeName
    }
  }, [offerKey, activityName, arcadeName])
}
