import type { ReactNode } from 'react'
import { useBranding } from '../api/branding'
import { BrandMark, Card } from '../components/ui'
import { DEFAULT_BRANDING } from '../theme/branding'

/** The frame of the login and registration screens: the arcade's mark above one card. */
export function AuthLayout({ title, children }: { title: string; children: ReactNode }) {
  const branding = useBranding().data ?? DEFAULT_BRANDING
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-8 bg-bg px-4 py-10">
      <BrandMark name={branding.name} logoUrl={branding.logoUrl} size="lg" />
      <Card className="w-full max-w-sm p-6 sm:p-6">
        <h1 className="mb-5 text-[22px] font-bold">{title}</h1>
        {children}
      </Card>
    </div>
  )
}
