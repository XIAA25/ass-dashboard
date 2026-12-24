import { Link } from 'react-router'
import { useMe } from '../api/auth'
import { useBranding } from '../api/branding'
import { toUserMessage } from '../api/errors'
import { isAdmin } from '../api/types'
import { Banner, Card, ErrorMessage, QrCode, Spinner } from '../components/ui'
import { isThisDevice } from '../lib/address'

/** The QR code that opens the dashboard on a phone (DESIGN.md, Join by QR code). */
export function JoinPage() {
  const branding = useBranding()
  const me = useMe().data
  if (branding.isPending) return <Spinner />
  if (branding.isError) return <ErrorMessage>{toUserMessage(branding.error)}</ErrorMessage>

  const { name, playerAddress } = branding.data
  // Without an address from the admin: the one this page is open on, unless only this device can open that.
  const address = playerAddress ?? (isThisDevice(window.location.hostname) ? null : window.location.origin)
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-1">
        <h1 className="text-[28px] font-bold">Join by QR code</h1>
        <p className="text-[15px] text-fg-muted">
          Scan it with a phone&apos;s camera to open {name}. The phone must be on the same network as the
          arcade.
        </p>
      </div>
      {address ? (
        <Card className="mx-auto flex w-full max-w-[min(100%,calc(100dvh-260px),720px)] min-w-[260px] flex-col items-center gap-3">
          <QrCode text={address} label={`QR code for ${address}`} />
          <p className="text-center font-display text-lg font-semibold break-all select-all sm:text-2xl">
            {address}
          </p>
        </Card>
      ) : (
        <Banner tone="warning">
          This page is open on {window.location.host}, which only works on this device.{' '}
          {me && isAdmin(me) ? (
            <>
              Fill in the address for phones in the{' '}
              <Link to="/admin/settings" className="font-semibold text-primary-ink underline">
                settings
              </Link>
              .
            </>
          ) : (
            'Ask the admin to fill in the address for phones.'
          )}
        </Banner>
      )}
    </div>
  )
}
