import { useQueryClient } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { NavLink, useNavigate } from 'react-router'
import { logout, useMe } from '../api/auth'
import { useBranding } from '../api/branding'
import { isAdmin } from '../api/types'
import { DEFAULT_BRANDING } from '../theme/branding'
import { BrandMark } from './ui'

/** The frame around every logged-in screen: the arcade's name and logo, the navigation, logout. */
export function AppShell({ children }: { children: ReactNode }) {
  const me = useMe()
  const branding = useBranding().data ?? DEFAULT_BRANDING
  const queryClient = useQueryClient()
  const navigate = useNavigate()

  async function handleLogout() {
    try {
      await logout()
    } finally {
      // Forget everything loaded for this user, whatever the server answered.
      queryClient.removeQueries({ predicate: (query) => query.queryKey[0] !== 'branding' })
      navigate('/login', { replace: true })
    }
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="bg-brand text-on-brand">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <NavLink to="/" aria-label="Home">
            <BrandMark name={branding.name} logoUrl={branding.logoUrl} />
          </NavLink>
          <nav className="flex items-center gap-1 text-sm font-medium">
            <HeaderLink to="/">Home</HeaderLink>
            {me.data && isAdmin(me.data) && <HeaderLink to="/admin/branding">Branding</HeaderLink>}
            <span className="ml-3 opacity-80">{me.data?.username}</span>
            <button
              type="button"
              onClick={handleLogout}
              className="ml-2 rounded-lg px-3 py-1.5 hover:bg-brand-strong focus-visible:outline-2 focus-visible:outline-on-brand"
            >
              Log out
            </button>
          </nav>
        </div>
      </header>
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6">{children}</main>
    </div>
  )
}

function HeaderLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <NavLink
      to={to}
      end
      className={({ isActive }) =>
        `rounded-lg px-3 py-1.5 hover:bg-brand-strong ${isActive ? 'bg-brand-strong' : ''}`
      }
    >
      {children}
    </NavLink>
  )
}
