import type { ReactNode } from 'react'
import { Banner } from '../../components/ui'

/** What the numbers above it lead to: quiet, or tinted when that can't be what the admin wants. */
export function SettingsNote({ warning, children }: { warning: boolean; children: ReactNode }) {
  if (warning) return <Banner tone="warning">{children}</Banner>
  return <p className="text-[13px] leading-normal text-fg-subtle">{children}</p>
}
