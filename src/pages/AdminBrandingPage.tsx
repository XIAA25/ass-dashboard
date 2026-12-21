import { useQueryClient } from '@tanstack/react-query'
import { useEffect, useState, type ChangeEvent, type CSSProperties, type FormEvent } from 'react'
import { brandingKeys, removeLogo, updateBranding, uploadLogo, useBranding } from '../api/branding'
import { toUserMessage } from '../api/errors'
import type { Branding } from '../api/types'
import { BrandMark, Button, Card, ErrorMessage, Spinner, TextField } from '../components/ui'
import { brandStyle } from '../theme/branding'

const HEX_COLOR = /^#[0-9a-fA-F]{6}$/

/**
 * The admin changes the arcade's name, main colour and logo. The preview re-themes only its own box (the
 * colour variables are set on it), so the unsaved colour can be judged without changing the rest of the app.
 * Saving updates the shared branding query; BrandingSync then applies it everywhere.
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
  const [color, setColor] = useState(saved.primaryColor)
  const [error, setError] = useState<unknown>(null)
  const [busy, setBusy] = useState(false)
  const [savedMessage, setSavedMessage] = useState(false)

  // A save elsewhere (another admin, another tab) replaces the starting values.
  useEffect(() => {
    setName(saved.name)
    setColor(saved.primaryColor)
  }, [saved.name, saved.primaryColor])

  const colorIsValid = HEX_COLOR.test(color)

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
    void run(() => updateBranding(name, color))
  }

  function handleLogoChosen(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = '' // so choosing the same file again still triggers a change
    if (file) void run(() => uploadLogo(file))
  }

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-bold">Branding</h1>
      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <TextField
              id="branding-name"
              label="Arcade name (1 to 40 characters)"
              value={name}
              maxLength={40}
              onChange={(event) => setName(event.target.value)}
              required
            />
            <div className="flex flex-col gap-1">
              <label htmlFor="branding-color" className="text-sm font-medium text-zinc-700">
                Main colour
              </label>
              <div className="flex items-center gap-3">
                <input
                  id="branding-color"
                  type="color"
                  value={colorIsValid ? color : '#000000'}
                  onChange={(event) => setColor(event.target.value)}
                  className="h-10 w-14 rounded border border-zinc-300 bg-white"
                />
                <input
                  aria-label="Main colour as #rrggbb"
                  value={color}
                  onChange={(event) => setColor(event.target.value.trim())}
                  className="w-28 rounded-lg border border-zinc-300 px-3 py-2 font-mono text-sm"
                />
              </div>
              {!colorIsValid && (
                <p className="text-sm text-red-700">Write it as #rrggbb, for example #f97316.</p>
              )}
            </div>
            <Button type="submit" disabled={busy || !colorIsValid}>
              Save name and colour
            </Button>
          </form>

          <hr className="my-6 border-zinc-200" />

          <div className="flex flex-col gap-3">
            <span className="text-sm font-medium text-zinc-700">Logo (PNG, JPEG or WebP, at most 1 MB)</span>
            <div className="flex flex-wrap items-center gap-3">
              <label
                htmlFor="branding-logo"
                className="rounded-lg border border-zinc-300 bg-white px-4 py-2 text-sm font-semibold hover:bg-zinc-100"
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
                  Remove logo
                </Button>
              )}
            </div>
          </div>

          <div className="mt-4 flex flex-col gap-2">
            {error !== null && <ErrorMessage>{toUserMessage(error)}</ErrorMessage>}
            {savedMessage && (
              <p role="status" className="text-sm text-zinc-600">
                Saved. Everyone sees it on their next refresh.
              </p>
            )}
          </div>
        </Card>

        <Card>
          <h2 className="mb-3 text-sm font-medium text-zinc-700">Preview</h2>
          <div
            data-testid="branding-preview"
            style={brandStyle(colorIsValid ? color : saved.primaryColor) as CSSProperties}
            className="overflow-hidden rounded-xl border border-zinc-200"
          >
            <div className="bg-brand px-4 py-3 text-on-brand">
              <BrandMark name={name.trim() || saved.name} logoUrl={saved.logoUrl} />
            </div>
            <div className="flex flex-col gap-3 bg-brand-soft p-4">
              <p className="text-sm text-zinc-700">Buttons and highlights use the main colour.</p>
              <div className="flex gap-2">
                <Button type="button">Join queue</Button>
                <Button type="button" variant="secondary">
                  Leave
                </Button>
              </div>
            </div>
          </div>
        </Card>
      </div>
    </div>
  )
}
