import type { Branding } from '../api/types'

/**
 * Applies the arcade's branding to the whole app.
 *
 * Every component colours brand elements with the theme tokens of index.css (`bg-brand`, `text-on-brand`,
 * `bg-brand-strong`, `bg-brand-soft`, ...), never with a fixed colour. Those tokens read the CSS variables set
 * here on the document root, so one call re-themes every screen. The other shades are derived from the main
 * colour in CSS (color-mix), and the text colour on it is chosen here for contrast, so any colour an admin picks
 * stays readable.
 *
 * The last branding is kept on the device and applied before the first render (main.tsx), so the default
 * colours do not flash before the arcade's own appear.
 */

export const DEFAULT_BRANDING: Branding = {
  name: 'Arcade Scheduling System',
  primaryColor: '#2563eb',
  logoUrl: null,
}

const STORAGE_KEY = 'ass.branding'
const DARK_TEXT = '#111827'
const LIGHT_TEXT = '#ffffff'
const HEX_COLOR = /^#[0-9a-fA-F]{6}$/

export function applyBranding(branding: Branding): void {
  const root = document.documentElement
  root.style.setProperty('--color-brand', branding.primaryColor)
  root.style.setProperty('--color-on-brand', textColorOn(branding.primaryColor))
  document.title = branding.name
  setFavicon(branding.logoUrl ?? '/favicon.svg')
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(branding))
  } catch {
    // Storage can be full or disabled (private browsing): the branding still applies, it just is not remembered.
  }
}

/** The branding remembered on this device, or the defaults. */
export function rememberedBranding(): Branding {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null') as Partial<Branding> | null
    if (stored && typeof stored.name === 'string' && HEX_COLOR.test(stored.primaryColor ?? '')) {
      return {
        name: stored.name,
        primaryColor: stored.primaryColor as string,
        logoUrl: typeof stored.logoUrl === 'string' ? stored.logoUrl : null,
      }
    }
  } catch {
    // Unreadable or malformed: fall back to the defaults.
  }
  return DEFAULT_BRANDING
}

/**
 * Dark or white text, whichever contrasts more with the background colour (WCAG 2 contrast ratio). A bright
 * yellow brand gets dark text, a dark blue one white text.
 */
export function textColorOn(background: string): string {
  const backgroundLuminance = relativeLuminance(background)
  const withLight = (relativeLuminance(LIGHT_TEXT) + 0.05) / (backgroundLuminance + 0.05)
  const withDark = (backgroundLuminance + 0.05) / (relativeLuminance(DARK_TEXT) + 0.05)
  return withDark > withLight ? DARK_TEXT : LIGHT_TEXT
}

/** Style values that re-theme one part of the page only, e.g. a live preview of an unsaved colour. */
export function brandStyle(primaryColor: string): Record<string, string> {
  return { '--color-brand': primaryColor, '--color-on-brand': textColorOn(primaryColor) }
}

// WCAG 2 relative luminance of a #rrggbb colour.
function relativeLuminance(hex: string): number {
  const channels = [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16) / 255)
  const [r, g, b] = channels.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

function setFavicon(href: string): void {
  let link = document.querySelector<HTMLLinkElement>('link[rel="icon"]')
  if (!link) {
    link = document.createElement('link')
    link.rel = 'icon'
    document.head.appendChild(link)
  }
  link.removeAttribute('type')
  link.href = href
}
