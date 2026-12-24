import { Link } from 'react-router'
import { useMe } from '../api/auth'
import { useBranding } from '../api/branding'
import { toUserMessage } from '../api/errors'
import { isAdmin } from '../api/types'
import { Banner, ErrorMessage, Page, QrCode, Spinner } from '../components/ui'
import { isThisDevice } from '../lib/address'

/** The QR code that opens the dashboard on a phone (DESIGN.md, Join by QR code). */
export function JoinPage() {
  const branding = useBranding()
  const me = useMe().data
  if (branding.isPending) return <Spinner />
  if (branding.isError) return <ErrorMessage>{toUserMessage(branding.error)}</ErrorMessage>

  const { playerAddress } = branding.data
  // Without an address from the admin: the one this page is open on, unless only this device can open that.
  const address = playerAddress ?? (isThisDevice(window.location.hostname) ? null : window.location.origin)
  return (
    <Page title="Join by QR code" back={{ to: '/account', label: 'Account' }} width="form">
      {address ? (
        // As large as fits without scrolling, for a TV across the room.
        <div className="mx-auto flex w-[min(100%,max(220px,calc(100dvh-340px)))] flex-col items-center text-center">
          <QrCode text={address} label={`QR code for ${address}`} />
          {/* People type an address without its "http://". */}
          <p className="mt-7 text-xl break-all select-all sm:text-[26px]">
            {address.replace(/^http:\/\//, '')}
          </p>
          <p className="mt-1 text-sm text-fg-subtle">
            Scan to join. Your phone must be on the arcade’s network.
          </p>
        </div>
      ) : (
        <Banner tone="warning">
          This page is open on {window.location.host}, which only works on this device.{' '}
          {me && isAdmin(me) ? (
            <>
              Fill in the address for phones in the{' '}
              <Link to="/admin/settings/qr-code" className="underline underline-offset-3">
                settings
              </Link>
              .
            </>
          ) : (
            'Ask the admin to fill in the address for phones.'
          )}
        </Banner>
      )}
    </Page>
  )
}
