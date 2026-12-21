import type { ReactNode } from 'react'
import { useBranding } from '../api/branding'
import { BrandMark, Card } from '../components/ui'
import { DEFAULT_BRANDING } from '../theme/branding'

/** The frame of the login and registration screens: the arcade's logo and name above a card. */
export function AuthLayout({ title, children }: { title: string; children: ReactNode }) {
  const branding = useBranding().data ?? DEFAULT_BRANDING
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-6 bg-brand-soft px-4 py-10">
      <div className="text-brand-strong">
        <BrandMark name={branding.name} logoUrl={branding.logoUrl} size="lg" />
      </div>
      <Card className="w-full max-w-sm">
        <h1 className="mb-4 text-xl font-semibold">{title}</h1>
        {children}
      </Card>
    </div>
  )
}
