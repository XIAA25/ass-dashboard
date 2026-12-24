import { useQueryClient } from '@tanstack/react-query'
import { useEffect, useState, type ChangeEvent, type CSSProperties, type FormEvent } from 'react'
import { brandingKeys, removeLogo, updateBranding, uploadLogo, useBranding } from '../api/branding'
import { toUserMessage } from '../api/errors'
import type { Branding } from '../api/types'
import {
  DefaultLogo,
  Button,
  CaughtUpChip,
  ColorField,
  ErrorMessage,
  Page,
  PriorityChip,
  Spinner,
  TextField,
} from '../components/ui'
import { brandVariables } from '../theme/branding'

const HEX_COLOR = /^#[0-9a-fA-F]{6}$/

/**
 * The admin brands the installation: name, primary and secondary colours, the currency's name, logo (DESIGN.md, Settings and branding). The preview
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
    primary: HEX_COLOR.test(primary) ? primary : saved.primaryColor,
    secondary: HEX_COLOR.test(secondary) ? secondary : saved.secondaryColor,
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
    <Page title="Branding" width="wide">
      <div className="grid items-start gap-10 lg:grid-cols-[280px_minmax(0,1fr)] lg:gap-[72px]">
        <form onSubmit={handleSubmit} className="flex max-w-[420px] flex-col gap-[22px]">
          <TextField
            id="branding-name"
            label="Arcade name"
            value={name}
            maxLength={40}
            onChange={(event) => setName(event.target.value)}
            required
          />
          <TextField
            id="branding-currency"
            label="Currency name"
            value={currencyName}
            maxLength={30}
            onChange={(event) => setCurrencyName(event.target.value)}
            required
          />
          <ColorField id="branding-primary" label="Main colour" value={primary} onChange={setPrimary} />
          <ColorField
            id="branding-secondary"
            label="Second colour"
            value={secondary}
            onChange={setSecondary}
          />
          <Logo
            url={saved.logoUrl}
            busy={busy}
            onChoose={handleLogoChosen}
            onRemove={() => void run(removeLogo)}
          />
          {error !== null && <ErrorMessage>{toUserMessage(error)}</ErrorMessage>}
          <div className="flex flex-wrap items-center gap-x-[22px] gap-y-2">
            <Button type="submit" disabled={busy || !valid}>
              Save
            </Button>
            <p role="status" className="text-sm text-fg-subtle">
              {savedMessage && 'Saved for everyone.'}
            </p>
          </div>
        </form>
        <section aria-label="Preview" className="grid gap-4 sm:grid-cols-2">
          <Preview theme="light" {...preview} />
          <Preview theme="dark" {...preview} />
        </section>
      </div>
    </Page>
  )
}

/** The logo is stored as soon as it is chosen: it doesn't wait for "Save". */
function Logo({
  url,
  busy,
  onChoose,
  onRemove,
}: {
  url: string | null
  busy: boolean
  onChoose: (event: ChangeEvent<HTMLInputElement>) => void
  onRemove: () => void
}) {
  return (
    <div>
      <div className="flex min-h-11 items-center gap-5">
        <span className="flex flex-1 items-center gap-3 text-[15px]">
          Logo
          {url ? (
            <img src={url} alt="Current logo" className="max-h-8 max-w-16 object-contain" />
          ) : (
            <DefaultLogo className="h-5" />
          )}
        </span>
        <label
          htmlFor="branding-logo"
          className="inline-flex h-11 cursor-pointer items-center rounded-md text-sm text-fg-subtle outline-offset-2 hover:text-fg has-focus-visible:outline-2 has-focus-visible:outline-secondary"
        >
          {url ? 'Replace' : 'Upload'}
          <input
            id="branding-logo"
            type="file"
            aria-label={url ? 'Replace the logo' : 'Upload a logo'}
            accept="image/png,image/jpeg,image/webp"
            onChange={onChoose}
            disabled={busy}
            className="sr-only"
          />
        </label>
        {url && (
          <Button
            type="button"
            variant="danger"
            aria-label="Remove the logo"
            disabled={busy}
            onClick={onRemove}
          >
            Remove
          </Button>
        )}
      </div>
      <p className="text-[13px] text-fg-subtle">PNG, JPEG or WebP, up to 5 MB.</p>
    </div>
  )
}

/** A miniature board in one theme, with the given colours: its own variables, so only this box changes. */
function Preview({
  theme,
  primary,
  secondary,
}: {
  theme: 'light' | 'dark'
  primary: string
  secondary: string
}) {
  const row = 'flex min-h-[42px] items-center gap-2 border-t border-border text-sm text-fg-subtle'
  return (
    <div
      data-theme={theme}
      data-testid={`branding-preview-${theme}`}
      style={brandVariables(primary, secondary) as CSSProperties}
      className="rounded-[10px] border border-border bg-bg p-5 text-fg"
    >
      {/* Real components, only to look at. */}
      <div inert>
        <p className="text-[13px] text-fg-subtle">CHUNITHM</p>
        <p className="mb-4 text-[22px] font-medium tracking-[-0.02em]">You’re next</p>
        <div className={row}>
          <span className="flex-1 text-[15px] text-fg">maimai DX</span>
          <Button type="button" variant="add">
            Join
          </Button>
        </div>
        <div className={row}>
          mira <PriorityChip />
        </div>
        <div className={row}>
          jonas <CaughtUpChip count={1} />
        </div>
        <div className="mt-3">
          <Button type="button">Accept my turn</Button>
        </div>
      </div>
    </div>
  )
}
