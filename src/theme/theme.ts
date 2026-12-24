import { useState } from 'react'

/**
 * Each player's theme: light, dark, or the same as their device (the default). Kept on their device only; the
 * backend never knows it. Applied as `data-theme` on the document root, which switches the neutral tokens in
 * index.css; the brand colours stay the same in both themes.
 */

export type ThemePreference = 'light' | 'dark' | 'system'

const STORAGE_KEY = 'ass.theme'
const DEVICE_PREFERS_DARK = '(prefers-color-scheme: dark)'

function storedThemePreference(): ThemePreference {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (stored === 'light' || stored === 'dark' || stored === 'system') return stored
  } catch {
    // Storage disabled: follow the device.
  }
  return 'system'
}

function resolvedTheme(preference: ThemePreference): 'light' | 'dark' {
  if (preference !== 'system') return preference
  return window.matchMedia(DEVICE_PREFERS_DARK).matches ? 'dark' : 'light'
}

/** Sets the theme on the document now. */
function applyTheme(preference: ThemePreference): void {
  document.documentElement.dataset.theme = resolvedTheme(preference)
}

/** Before the first render (main.tsx): the remembered theme, on every screen, also when the device changes its own. */
export function startTheme(): void {
  applyTheme(storedThemePreference())
  window.matchMedia(DEVICE_PREFERS_DARK).addEventListener('change', () => applyTheme(storedThemePreference()))
}

/** The player's preference and a setter that applies and remembers it. */
export function useThemePreference(): [ThemePreference, (preference: ThemePreference) => void] {
  const [preference, setPreference] = useState<ThemePreference>(storedThemePreference)

  function choose(next: ThemePreference) {
    try {
      localStorage.setItem(STORAGE_KEY, next)
    } catch {
      // Not remembered, but applied for this visit.
    }
    applyTheme(next)
    setPreference(next)
  }

  return [preference, choose]
}
