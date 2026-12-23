import { useQueryClient } from '@tanstack/react-query'
import { useState, type ReactNode } from 'react'
import { Link, NavLink, useNavigate } from 'react-router'
import { UnlockNotice } from '../achievements/UnlockNotice'
import { logout, useMe } from '../api/auth'
import { useBranding } from '../api/branding'
import { useDiscordSettings } from '../api/discord'
import { forgetUser } from '../api/queryClient'
import { isAdmin } from '../api/types'
import { DEFAULT_BRANDING } from '../theme/branding'
import { useThemePreference, type ThemePreference } from '../theme/theme'
import { ChangePasswordSheet } from './ChangePasswordSheet'
import { DiscordSheet } from './DiscordSheet'
import { MetaGameSheet } from './MetaGameSheet'
import { Avatar, BrandMark, DeviceIcon, Menu, MenuItem, MoonIcon, SunIcon } from './ui'

const THEMES: { value: ThemePreference; label: string; icon: ReactNode }[] = [
  { value: 'light', label: 'Light', icon: <SunIcon size={18} /> },
  { value: 'dark', label: 'Dark', icon: <MoonIcon size={18} /> },
  { value: 'system', label: 'Same as my device', icon: <DeviceIcon size={18} /> },
]

/** The frame of every logged-in screen (DESIGN.md, Layout): the arcade's mark, admin navigation, theme, account. */
export function AppShell({ children }: { children: ReactNode }) {
  const me = useMe().data
  const branding = useBranding().data ?? DEFAULT_BRANDING
  const discord = useDiscordSettings().data
  const [changingPassword, setChangingPassword] = useState(false)
  const [discordOpen, setDiscordOpen] = useState(false)
  const [metaGameOpen, setMetaGameOpen] = useState(false)
  const [theme, setTheme] = useThemePreference()
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const admin = me !== undefined && isAdmin(me)

  async function handleLogout() {
    try {
      await logout()
    } finally {
      // Whatever the server answered.
      forgetUser(queryClient)
      navigate('/login', { replace: true })
    }
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-30 border-b border-border bg-surface">
        <div className="mx-auto flex h-14 max-w-[1120px] items-center gap-3 px-4 sm:h-16 sm:gap-6 sm:px-6">
          <Link to="/" aria-label="Board" className="min-w-0 rounded-lg">
            <BrandMark name={branding.name} logoUrl={branding.logoUrl} />
          </Link>
          <nav aria-label="Main" className="hidden flex-1 items-center gap-1 lg:flex">
            <HeaderLink to="/">Board</HeaderLink>
            <HeaderLink to="/dinner">Dinner</HeaderLink>
            {me?.metaGameOptIn && <HeaderLink to="/achievements">Achievements</HeaderLink>}
            {admin && (
              <>
                <HeaderLink to="/admin/activities">Activities</HeaderLink>
                <HeaderLink to="/admin/players">Players</HeaderLink>
                <HeaderLink to="/admin/settings">Settings</HeaderLink>
                <HeaderLink to="/admin/branding">Branding</HeaderLink>
              </>
            )}
          </nav>
          <span className="flex-1 lg:hidden" />
          <Menu label="Theme" button={THEMES.find((option) => option.value === theme)?.icon}>
            {(close) =>
              THEMES.map((option) => (
                <MenuItem
                  key={option.value}
                  icon={option.icon}
                  checked={theme === option.value}
                  onSelect={() => {
                    setTheme(option.value)
                    close()
                  }}
                >
                  {option.label}
                </MenuItem>
              ))
            }
          </Menu>
          <Menu label="Account" button={me ? <Avatar name={me.username} me size={34} /> : null}>
            {(close) => (
              <>
                <p className="px-3 pt-2 pb-1 text-[13px] text-fg-subtle">
                  Logged in as <span className="font-semibold text-fg">{me?.username}</span>
                </p>
                <MenuItem
                  onSelect={() => {
                    close()
                    navigate('/dinner')
                  }}
                >
                  Dinner
                </MenuItem>
                {me?.metaGameOptIn && (
                  <MenuItem
                    onSelect={() => {
                      close()
                      navigate('/achievements')
                    }}
                  >
                    Achievements
                  </MenuItem>
                )}
                {admin && (
                  <>
                    <MenuItem
                      onSelect={() => {
                        close()
                        navigate('/admin/activities')
                      }}
                    >
                      Activities
                    </MenuItem>
                    <MenuItem
                      onSelect={() => {
                        close()
                        navigate('/admin/achievements')
                      }}
                    >
                      Manage achievements
                    </MenuItem>
                    <MenuItem
                      onSelect={() => {
                        close()
                        navigate('/admin/players')
                      }}
                    >
                      Players
                    </MenuItem>
                    <MenuItem
                      onSelect={() => {
                        close()
                        navigate('/admin/settings')
                      }}
                    >
                      Settings
                    </MenuItem>
                    <MenuItem
                      onSelect={() => {
                        close()
                        navigate('/admin/branding')
                      }}
                    >
                      Branding
                    </MenuItem>
                  </>
                )}
                <MenuItem
                  onSelect={() => {
                    close()
                    setMetaGameOpen(true)
                  }}
                >
                  Meta-game
                </MenuItem>
                {discord?.available && (
                  <MenuItem
                    onSelect={() => {
                      close()
                      setDiscordOpen(true)
                    }}
                  >
                    Discord messages
                  </MenuItem>
                )}
                {/* Not for an admin: their password is the one in the installation's .env file. */}
                {me && !admin && (
                  <MenuItem
                    onSelect={() => {
                      close()
                      setChangingPassword(true)
                    }}
                  >
                    Change my password
                  </MenuItem>
                )}
                <MenuItem
                  onSelect={() => {
                    close()
                    void handleLogout()
                  }}
                >
                  Log out
                </MenuItem>
              </>
            )}
          </Menu>
        </div>
      </header>
      <main className="mx-auto flex w-full max-w-[1120px] flex-1 flex-col gap-4 px-4 py-4 sm:px-6 sm:py-6">
        {me && <UnlockNotice metaGameOptIn={me.metaGameOptIn} />}
        <div>{children}</div>
      </main>
      {changingPassword && <ChangePasswordSheet onClose={() => setChangingPassword(false)} />}
      {metaGameOpen && me && (
        <MetaGameSheet optedIn={me.metaGameOptIn} onClose={() => setMetaGameOpen(false)} />
      )}
      {discordOpen && discord && (
        <DiscordSheet savedId={discord.discordUserId} onClose={() => setDiscordOpen(false)} />
      )}
    </div>
  )
}

function HeaderLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <NavLink
      to={to}
      end
      className={({ isActive }) =>
        `inline-flex h-9 items-center rounded-xl px-3.5 whitespace-nowrap text-sm font-semibold transition-colors ${
          isActive ? 'bg-surface-2 text-fg' : 'text-fg-muted hover:bg-surface-2 hover:text-fg'
        }`
      }
    >
      {children}
    </NavLink>
  )
}
