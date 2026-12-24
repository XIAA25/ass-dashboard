import type { Branding } from '../api/types'
import { defaultFavicon } from './defaultLogo'

/**
 * Applies the arcade's branding to the whole app: the two brand colours as CSS variables on the document root
 * (index.css derives every shade from them), the name as the tab title, the logo as the tab icon
 * (without one, the default logo in the main colour).
 *
 * Components never use a fixed colour for brand elements (DESIGN.md), so one call re-themes every screen. Text
 * on each brand colour is black or white, chosen here for contrast, so any colour an admin picks stays readable.
 * The last branding is kept on the device and applied before the first render (main.tsx), so the defaults do not
 * flash before the arcade's own colours.
 */

export const DEFAULT_BRANDING: Branding = {
  name: 'Arcade Scheduling System',
  primaryColor: '#2563eb',
  secondaryColor: '#5b4bff',
  currencyName: 'coins',
  playerAddress: null,
  logoUrl: null,
}

const STORAGE_KEY = 'ass.branding'
const DARK_TEXT = '#17171c'
const LIGHT_TEXT = '#ffffff'
const HEX_COLOR = /^#[0-9a-fA-F]{6}$/

export function applyBranding(branding: Branding): void {
  const root = document.documentElement
  for (const [name, value] of Object.entries(
    brandVariables(branding.primaryColor, branding.secondaryColor),
  )) {
    root.style.setProperty(name, value)
  }
  document.title = branding.name
  setFavicon(branding.logoUrl ?? defaultFavicon(branding.primaryColor))
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(branding))
  } catch {
    // Storage full or disabled (private browsing): the branding still applies, it just is not remembered.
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
        secondaryColor: HEX_COLOR.test(stored.secondaryColor ?? '')
          ? (stored.secondaryColor as string)
          : DEFAULT_BRANDING.secondaryColor,
        currencyName:
          typeof stored.currencyName === 'string' ? stored.currencyName : DEFAULT_BRANDING.currencyName,
        playerAddress: typeof stored.playerAddress === 'string' ? stored.playerAddress : null,
        logoUrl: typeof stored.logoUrl === 'string' ? stored.logoUrl : null,
      }
    }
  } catch {
    // Unreadable or malformed: fall back to the defaults.
  }
  return DEFAULT_BRANDING
}

/**
 * The raw brand variables for two colours. Set on the document root by applyBranding, or as a container's style
 * to preview unsaved colours on part of a page only.
 */
export function brandVariables(primaryColor: string, secondaryColor: string): Record<string, string> {
  return {
    '--brand-primary': primaryColor,
    '--brand-on-primary': textColorOn(primaryColor),
    '--brand-secondary': secondaryColor,
    '--brand-on-secondary': textColorOn(secondaryColor),
  }
}

/** Dark or white text, whichever contrasts more with the background colour (WCAG 2 contrast ratio). */
export function textColorOn(background: string): string {
  const backgroundLuminance = relativeLuminance(background)
  const withLight = (relativeLuminance(LIGHT_TEXT) + 0.05) / (backgroundLuminance + 0.05)
  const withDark = (backgroundLuminance + 0.05) / (relativeLuminance(DARK_TEXT) + 0.05)
  return withDark > withLight ? DARK_TEXT : LIGHT_TEXT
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
