import { useState } from 'react'
import { useSearchParams } from 'react-router'
import { counted } from '../achievements/words'
import { useMe } from '../api/auth'
import { useBranding } from '../api/branding'
import { toUserMessage } from '../api/errors'
import { useMyGacha } from '../api/gacha'
import { MetaGameSheet } from '../components/MetaGameSheet'
import { Button, ErrorMessage, Page, Section, Spinner, TabLinks } from '../components/ui'
import { formatCoins } from '../lib/coins'
import { DEFAULT_BRANDING } from '../theme/branding'
import { MyItems } from './MyItems'
import { PullTab } from './PullTab'

/** The gacha (DESIGN.md): the balance, then pulling or the player's own collection. */
export function GachaPage() {
  const optedIn = useMe().data?.metaGameOptIn ?? false
  const gacha = useMyGacha(optedIn)
  const { currencyName } = useBranding().data ?? DEFAULT_BRANDING
  const [searchParams] = useSearchParams()
  const onItems = searchParams.get('tab') === 'items'
  const [metaGameOpen, setMetaGameOpen] = useState(false)

  return (
    <Page
      title="Gacha"
      detail={
        optedIn &&
        gacha.data &&
        `${formatCoins(gacha.data.balance)} ${currencyName}${
          gacha.data.freePulls > 0 ? ` and ${counted(gacha.data.freePulls, 'free pull', 'free pulls')}` : ''
        }`
      }
    >
      {!optedIn ? (
        <Section className="flex flex-col items-start gap-4">
          <p className="text-[15px] text-fg-muted">The meta-game is off, so there is no gacha for now.</p>
          <Button onClick={() => setMetaGameOpen(true)}>Turn on the meta-game</Button>
        </Section>
      ) : (
        <>
          <TabLinks
            label="Gacha"
            tabs={[
              { to: '/gacha', label: 'Pull', current: !onItems },
              { to: '/gacha?tab=items', label: 'My items', current: onItems },
            ]}
          />
          {gacha.data ? (
            onItems ? (
              <MyItems rarities={gacha.data.rarities} />
            ) : (
              <PullTab gacha={gacha.data} currencyName={currencyName} />
            )
          ) : gacha.isError ? (
            <ErrorMessage>{toUserMessage(gacha.error)}</ErrorMessage>
          ) : (
            <Spinner />
          )}
        </>
      )}
      {metaGameOpen && <MetaGameSheet optedIn={optedIn} onClose={() => setMetaGameOpen(false)} />}
    </Page>
  )
}
