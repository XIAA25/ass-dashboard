import { Link } from 'react-router'
import { useMe } from '../api/auth'
import { useBranding } from '../api/branding'
import { toUserMessage } from '../api/errors'
import { isAdmin } from '../api/types'
import { Banner, ErrorMessage, Page, QrCode, Section, Spinner } from '../components/ui'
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
    <Page
      title="Join by QR code"
      detail={
        <>
          Scan it with a phone&apos;s camera to open {name}. The phone must be on the same network as the
          arcade.
        </>
      }
    >
      {address ? (
        <Section className="mx-auto flex w-full max-w-[min(100%,calc(100dvh-260px),720px)] min-w-[260px] flex-col items-center gap-3">
          <QrCode text={address} label={`QR code for ${address}`} />
          <p className="text-center text-lg font-medium break-all select-all sm:text-2xl">{address}</p>
        </Section>
      ) : (
        <Banner tone="warning">
          This page is open on {window.location.host}, which only works on this device.{' '}
          {me && isAdmin(me) ? (
            <>
              Fill in the address for phones in the{' '}
              <Link to="/admin/settings" className="font-medium text-primary-ink underline">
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
