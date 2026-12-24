import type { ReactNode } from 'react'
import { Link, NavLink, useLocation } from 'react-router'
import { UnlockNotice } from '../achievements/UnlockNotice'
import { useMe } from '../api/auth'
import { useBranding } from '../api/branding'
import { isAdmin, type User } from '../api/types'
import { GiftNotice } from '../gacha/GiftNotice'
import { DEFAULT_BRANDING } from '../theme/branding'
import { ADMIN_PAGES, FEEDBACK_URL, PLAYER_PAGES, type NavPage } from './pages'
import { AccountIcon, BrandMark, GitHubIcon } from './ui'

/**
 * The frame of every logged-in screen (DESIGN.md, Navigation): a sidebar from `lg`, a bar at the bottom below it. The
 * page's column is centred in the room that is left, with the news above it, as wide as the page.
 */
export function AppShell({ children }: { children: ReactNode }) {
  const me = useMe().data
  if (!me) return null
  const pages = PLAYER_PAGES.filter((page) => !page.metaGame || me.metaGameOptIn)

  return (
    <div className="min-h-dvh lg:pl-52">
      <Sidebar me={me} pages={pages} />
      <main className="grid grid-cols-[minmax(0,max-content)] justify-center gap-6 px-5 pt-5 pb-[calc(96px+env(safe-area-inset-bottom))] lg:gap-8 lg:px-10 lg:pt-9 lg:pb-16">
        {/* `w-0 min-w-full`: the notices take the page's width instead of setting it. */}
        <div className="-my-2 flex w-0 min-w-full flex-col empty:hidden">
          <UnlockNotice metaGameOptIn={me.metaGameOptIn} />
          <GiftNotice metaGameOptIn={me.metaGameOptIn} />
        </div>
        {children}
      </main>
      <BottomBar pages={pages} />
    </div>
  )
}

function Sidebar({ me, pages }: { me: User; pages: NavPage[] }) {
  const branding = useBranding().data ?? DEFAULT_BRANDING
  return (
    <div className="fixed inset-y-0 left-0 z-30 hidden w-52 flex-col overflow-y-auto border-r border-border bg-bg px-3 pt-7 pb-5 lg:flex">
      <header className="px-3 pb-6">
        <BrandMark name={branding.name} logoUrl={branding.logoUrl} />
      </header>
      <nav aria-label="Main" className="flex flex-col">
        {pages.map((page) => (
          <SideLink key={page.path} to={page.path} icon={<page.icon size={18} />}>
            {page.label}
          </SideLink>
        ))}
      </nav>
      {isAdmin(me) && (
        <nav aria-label="Admin" className="flex flex-col">
          <p className="px-3 pt-6 pb-1.5 text-[13px] text-fg-subtle">Admin</p>
          {ADMIN_PAGES.map((page) => (
            <SideLink key={page.path} to={page.path} icon={<page.icon size={18} />}>
              {page.label}
            </SideLink>
          ))}
        </nav>
      )}
      <div className="mt-auto flex flex-col pt-6">
        <a href={FEEDBACK_URL} target="_blank" rel="noreferrer" className={sideItem(false)}>
          <GitHubIcon size={18} />
          Give feedback
        </a>
        <nav aria-label="Account" className="flex flex-col">
          <SideLink to="/account" icon={<AccountIcon size={18} />}>
            {me.username}
          </SideLink>
        </nav>
      </div>
    </div>
  )
}

function SideLink({ to, icon, children }: { to: string; icon: ReactNode; children: string }) {
  return (
    <NavLink to={to} end={to === '/'} className={({ isActive }) => sideItem(isActive)}>
      <span className="shrink-0">{icon}</span>
      <span className="truncate">{children}</span>
    </NavLink>
  )
}

/** Slim for a mouse, 44 px on a tablet that is wide enough for the sidebar. */
function sideItem(current: boolean): string {
  return `flex h-[38px] shrink-0 items-center gap-3 rounded-lg px-3 text-sm transition-colors pointer-coarse:h-11 ${
    current ? 'font-medium text-fg' : 'text-fg-subtle hover:text-fg'
  }`
}

function BottomBar({ pages }: { pages: NavPage[] }) {
  const { pathname } = useLocation()
  // What an admin or a player reaches from Account belongs to it.
  const inAccount = ['/account', '/join', '/admin'].some((path) => pathname.startsWith(path))
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-30 flex border-t border-border bg-bg pb-[env(safe-area-inset-bottom)] lg:hidden"
    >
      {pages.map((page) => (
        <NavLink
          key={page.path}
          to={page.path}
          end={page.path === '/'}
          className={({ isActive }) => barItem(isActive)}
        >
          <page.icon size={20} />
          {page.label}
        </NavLink>
      ))}
      {/* Not a NavLink: that only knows its own address. */}
      <Link to="/account" aria-current={inAccount ? 'page' : undefined} className={barItem(inAccount)}>
        <AccountIcon size={20} />
        Account
      </Link>
    </nav>
  )
}

function barItem(current: boolean): string {
  return `flex h-16 min-w-0 flex-1 flex-col items-center justify-center gap-0.5 text-[11px] ${
    current ? 'font-medium text-fg' : 'text-fg-subtle'
  }`
}
