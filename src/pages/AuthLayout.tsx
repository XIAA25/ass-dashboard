import type { ReactNode } from 'react'
import { useBranding } from '../api/branding'
import { BrandMark } from '../components/ui'
import { DEFAULT_BRANDING } from '../theme/branding'

/** The frame of the screens before the login (DESIGN.md): the arcade's logo and name, then one narrow column. */
export function AuthLayout({
  title,
  links,
  children,
}: {
  /** What the screen is for. Logging in needs no words. */
  title?: string
  /** Quiet links under the form. */
  links: ReactNode
  children: ReactNode
}) {
  const branding = useBranding().data ?? DEFAULT_BRANDING
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-bg px-5 py-10 text-fg">
      <div className="w-full max-w-80">
        <h1 className="mb-9">
          <BrandMark name={branding.name} logoUrl={branding.logoUrl} size="lg" />
        </h1>
        {title && <h2 className="-mt-3 mb-5 text-xl">{title}</h2>}
        {children}
        <div className="mt-2 flex flex-wrap justify-between gap-x-5">{links}</div>
      </div>
    </main>
  )
}
