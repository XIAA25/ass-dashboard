import { useQueryClient } from '@tanstack/react-query'
import { useEffect, useState, type ChangeEvent, type CSSProperties, type FormEvent } from 'react'
import { brandingKeys, removeLogo, updateBranding, uploadLogo, useBranding } from '../api/branding'
import { toUserMessage } from '../api/errors'
import type { Branding } from '../api/types'
import {
  BrandMark,
  Button,
  Card,
  CaughtUpChip,
  ColorField,
  ErrorMessage,
  PriorityChip,
  SeatDots,
  Spinner,
  TextField,
} from '../components/ui'
import { brandVariables } from '../theme/branding'

const HEX_COLOR = /^#[0-9a-fA-F]{6}$/

/**
 * The admin brands the installation: name, primary and secondary colours, the currency's name, logo (DESIGN.md, Brand). The preview
 * shows the unsaved values in both themes, on its own boxes only (the brand variables and the theme are set on
 * them), so the rest of the app does not change until saving.
 */
export function AdminBrandingPage() {
  const branding = useBranding()
  if (branding.isPending) return <Spinner />
  if (branding.isError) return <ErrorMessage>{toUserMessage(branding.error)}</ErrorMessage>
  return <BrandingForm saved={branding.data} />
}

function BrandingForm({ saved }: { saved: Branding }) {
  const queryClient = useQueryClient()
  const [name, setName] = useState(saved.name)
  const [primary, setPrimary] = useState(saved.primaryColor)
  const [secondary, setSecondary] = useState(saved.secondaryColor)
  const [currencyName, setCurrencyName] = useState(saved.currencyName)
  const [error, setError] = useState<unknown>(null)
  const [busy, setBusy] = useState(false)
  const [savedMessage, setSavedMessage] = useState(false)

  // A save elsewhere (another admin, another tab) replaces the starting values.
  useEffect(() => {
    setName(saved.name)
    setPrimary(saved.primaryColor)
    setSecondary(saved.secondaryColor)
    setCurrencyName(saved.currencyName)
  }, [saved.name, saved.primaryColor, saved.secondaryColor, saved.currencyName])

  const valid = HEX_COLOR.test(primary) && HEX_COLOR.test(secondary)
  const preview = {
    name: name.trim() || saved.name,
    primary: HEX_COLOR.test(primary) ? primary : saved.primaryColor,
    secondary: HEX_COLOR.test(secondary) ? secondary : saved.secondaryColor,
    logoUrl: saved.logoUrl,
  }

  async function run(action: () => Promise<Branding>) {
    setBusy(true)
    setError(null)
    setSavedMessage(false)
    try {
      queryClient.setQueryData(brandingKeys.branding, await action())
      setSavedMessage(true)
    } catch (failure) {
      setError(failure)
    } finally {
      setBusy(false)
    }
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    void run(() => updateBranding(name, primary, secondary, currencyName))
  }

  function handleLogoChosen(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = '' // so choosing the same file again still triggers a change
    if (file) void run(() => uploadLogo(file))
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-1">
        <h1 className="text-[28px] font-bold">Branding</h1>
        <p className="text-[15px] text-fg-muted">
          How the arcade looks for everyone. Each player picks light or dark for themselves.
        </p>
      </div>
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        <Card className="flex flex-col gap-6">
          <form onSubmit={handleSubmit} className="flex flex-col gap-5">
            <TextField
              id="branding-name"
              label="Arcade name"
              hint="1 to 40 characters. Shown in the header and the browser tab."
              value={name}
              maxLength={40}
              onChange={(event) => setName(event.target.value)}
              required
            />
            <ColorField
              id="branding-primary"
              label="Primary colour"
              hint="Buttons, your turn, the player's status."
              value={primary}
              onChange={setPrimary}
            />
            <ColorField
              id="branding-secondary"
              label="Secondary colour"
              hint="Catch-ups, the player's own row, links."
              value={secondary}
              onChange={setSecondary}
            />
            <TextField
              id="branding-currency"
              label="Currency name"
              hint="1 to 30 characters. What achievements pay, shown after the amount: 300 coins."
              value={currencyName}
              maxLength={30}
              onChange={(event) => setCurrencyName(event.target.value)}
              required
            />
            <Button type="submit" disabled={busy || !valid}>
              Save
            </Button>
          </form>

          <div className="flex flex-col gap-3 border-t border-border pt-5">
            <span className="text-[13px] font-semibold text-fg-muted">Logo</span>
            <div className="flex items-center gap-4">
              <div className="flex size-16 shrink-0 items-center justify-center rounded-2xl border border-border bg-surface-2">
                {saved.logoUrl ? (
                  <img src={saved.logoUrl} alt="Current logo" className="max-h-12 max-w-12 object-contain" />
                ) : (
                  <span className="text-[11px] text-fg-subtle">None</span>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                <label
                  htmlFor="branding-logo"
                  className="inline-flex h-11 items-center rounded-xl border border-border-strong bg-surface px-4 text-[15px] font-semibold text-fg hover:bg-surface-2"
                >
                  {saved.logoUrl ? 'Replace logo' : 'Upload logo'}
                </label>
                <input
                  id="branding-logo"
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleLogoChosen}
                  disabled={busy}
                  className="sr-only"
                />
                {saved.logoUrl && (
                  <Button variant="danger" disabled={busy} onClick={() => void run(removeLogo)}>
                    Remove
                  </Button>
                )}
              </div>
            </div>
            <p className="text-[13px] text-fg-subtle">PNG, JPEG or WebP, up to 5 MB.</p>
          </div>

          {error !== null && <ErrorMessage>{toUserMessage(error)}</ErrorMessage>}
          {savedMessage && (
            <p role="status" className="text-[13px] font-medium text-fg-muted">
              Saved. Everyone sees it on their next refresh.
            </p>
          )}
        </Card>

        <section aria-label="Preview" className="flex flex-col gap-3">
          <span className="label">Preview</span>
          <div className="grid gap-4 sm:grid-cols-2">
            <Preview theme="light" {...preview} />
            <Preview theme="dark" {...preview} />
          </div>
        </section>
      </div>
    </div>
  )
}

/** A miniature board in one theme, with the given brand: its own variables, so only this box changes. */
function Preview({
  theme,
  name,
  primary,
  secondary,
  logoUrl,
}: {
  theme: 'light' | 'dark'
  name: string
  primary: string
  secondary: string
  logoUrl: string | null
}) {
  return (
    <div
      data-theme={theme}
      data-testid={`branding-preview-${theme}`}
      style={brandVariables(primary, secondary) as CSSProperties}
      className="overflow-hidden rounded-2xl border border-border bg-bg text-fg"
    >
      <div className="flex h-12 items-center border-b border-border bg-surface px-3">
        <BrandMark name={name} logoUrl={logoUrl} />
      </div>
      <div className="flex flex-col gap-3 p-3">
        <div className="flex items-center justify-between rounded-xl bg-primary px-3 py-2.5 text-on-primary">
          <span className="font-display text-[15px] font-bold">You're #2 in line</span>
          <span className="timer text-xl font-bold">#2</span>
        </div>
        <div className="flex flex-col gap-2.5 rounded-xl border border-border bg-surface p-3">
          <div className="flex items-center justify-between">
            <span className="font-display font-semibold">maimai</span>
            <SeatDots taken={1} capacity={2} />
          </div>
          <div className="flex items-center gap-2 text-sm">
            <span className="flex-1 font-medium">Dario</span>
            <PriorityChip />
          </div>
          <div className="-mx-1.5 flex items-center gap-2 rounded-lg bg-secondary-soft px-1.5 py-1 text-sm">
            <span className="flex-1 font-semibold">You</span>
            <CaughtUpChip count={1} />
          </div>
          <span className="inline-flex h-9 items-center justify-center rounded-xl bg-primary text-sm font-semibold text-on-primary">
            Join the queue
          </span>
        </div>
      </div>
    </div>
  )
}
