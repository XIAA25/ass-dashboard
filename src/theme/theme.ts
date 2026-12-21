import { useEffect, useState } from 'react'

/**
 * Each player's theme: light, dark, or the same as their device (the default). Kept on their device only; the
 * backend never knows it. Applied as `data-theme` on the document root, which switches the neutral tokens in
 * index.css; the brand colours stay the same in both themes.
 */

export type ThemePreference = 'light' | 'dark' | 'system'

const STORAGE_KEY = 'ass.theme'
const DEVICE_PREFERS_DARK = '(prefers-color-scheme: dark)'

export function storedThemePreference(): ThemePreference {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (stored === 'light' || stored === 'dark' || stored === 'system') return stored
  } catch {
    // Storage disabled: follow the device.
  }
  return 'system'
}

export function resolvedTheme(preference: ThemePreference): 'light' | 'dark' {
  if (preference !== 'system') return preference
  return window.matchMedia(DEVICE_PREFERS_DARK).matches ? 'dark' : 'light'
}

/** Sets the theme on the document now. Called before the first render (main.tsx) and on every change. */
export function applyTheme(preference: ThemePreference): void {
  document.documentElement.dataset.theme = resolvedTheme(preference)
}

/** The player's preference and a setter that applies and remembers it; follows the device while on "system". */
export function useThemePreference(): [ThemePreference, (preference: ThemePreference) => void] {
  const [preference, setPreference] = useState<ThemePreference>(storedThemePreference)

  useEffect(() => {
    applyTheme(preference)
    if (preference !== 'system') return
    const query = window.matchMedia(DEVICE_PREFERS_DARK)
    const follow = () => applyTheme('system')
    query.addEventListener('change', follow)
    return () => query.removeEventListener('change', follow)
  }, [preference])

  function choose(next: ThemePreference) {
    try {
      localStorage.setItem(STORAGE_KEY, next)
    } catch {
      // Not remembered, but applied for this visit.
    }
    setPreference(next)
  }

  return [preference, choose]
}
