import type { ReactNode } from 'react'
import { Navigate, useParams } from 'react-router'
import { Page, TabLinks } from '../components/ui'
import { Backup } from './settings/Backup'
import { DinnerSettings } from './settings/DinnerSettings'
import { GachaSettings } from './settings/GachaSettings'
import { PlayerAddress } from './settings/PlayerAddress'
import { PrestigeSettings } from './settings/PrestigeSettings'
import { QueueSettings } from './settings/QueueSettings'

const TABS: { path: string; label: string; content: ReactNode }[] = [
  { path: '/admin/settings', label: 'Queue', content: <QueueSettings /> },
  { path: '/admin/settings/dinner', label: 'Dinner', content: <DinnerSettings /> },
  { path: '/admin/settings/prestige', label: 'Prestige', content: <PrestigeSettings /> },
  { path: '/admin/settings/gacha', label: 'Gacha', content: <GachaSettings /> },
  { path: '/admin/settings/qr-code', label: 'QR code', content: <PlayerAddress /> },
  { path: '/admin/settings/backup', label: 'Backup', content: <Backup /> },
]

/** The admin's settings (DESIGN.md, Settings and branding): a tab per feature, each with its own address. */
export function AdminSettingsPage() {
  const { tab } = useParams()
  const current = TABS.find((one) => one.path === `/admin/settings${tab ? `/${tab}` : ''}`)
  if (!current) return <Navigate to="/admin/settings" replace />
  return (
    <Page title="Settings" width="form">
      <div>
        <div className="-mt-4">
          <TabLinks
            label="Settings"
            tabs={TABS.map((one) => ({ to: one.path, label: one.label, current: one === current }))}
          />
        </div>
        <section aria-label={current.label} className="mt-6">
          {current.content}
        </section>
      </div>
    </Page>
  )
}
