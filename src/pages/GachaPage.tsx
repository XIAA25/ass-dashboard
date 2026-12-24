import { useSearchParams } from 'react-router'
import { useMe } from '../api/auth'
import { useBranding } from '../api/branding'
import { toUserMessage } from '../api/errors'
import { useMyGacha } from '../api/gacha'
import { MetaGameOff } from '../components/MetaGameOff'
import { ErrorMessage, Page, Spinner, TitleTabs } from '../components/ui'
import { formatCoins } from '../lib/coins'
import { DEFAULT_BRANDING } from '../theme/branding'
import { MyItems } from './MyItems'
import { PullTab } from './PullTab'

/** The gacha (DESIGN.md): pulling, or the player's own collection. */
export function GachaPage() {
  const optedIn = useMe().data?.metaGameOptIn ?? false
  const gacha = useMyGacha(optedIn)
  const { currencyName } = useBranding().data ?? DEFAULT_BRANDING
  const [searchParams] = useSearchParams()
  const onItems = searchParams.get('tab') === 'items'

  if (!optedIn) {
    return (
      <Page title="Gacha" width="wide">
        <MetaGameOff what="is no gacha" />
      </Page>
    )
  }
  return (
    <Page
      width="wide"
      title={
        <TitleTabs
          label="Gacha"
          tabs={[
            { to: '/gacha', label: 'Pull', current: !onItems },
            { to: '/gacha?tab=items', label: 'My items', current: onItems },
          ]}
        />
      }
      detail={gacha.data && `${formatCoins(gacha.data.balance)} ${currencyName}`}
    >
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
    </Page>
  )
}
