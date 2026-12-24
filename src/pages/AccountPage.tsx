import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { logout, useMe } from '../api/auth'
import { useDiscordSettings } from '../api/discord'
import { forgetUser } from '../api/queryClient'
import { isAdmin } from '../api/types'
import { ChangePasswordPopup } from '../components/ChangePasswordPopup'
import { DiscordPopup } from '../components/DiscordPopup'
import { MetaGamePopup } from '../components/MetaGamePopup'
import { ADMIN_PAGES, FEEDBACK_URL } from '../components/pages'
import { Button, ChoiceRow, GitHubIcon, List, ListRow, Page, Popup } from '../components/ui'
import { useThemePreference, type ThemePreference } from '../theme/theme'

const THEMES: { value: ThemePreference; label: string }[] = [
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
  { value: 'system', label: 'Same as my device' },
]

/** What a player sets for themselves, and on a phone the way to the admin pages (DESIGN.md, Account). */
export function AccountPage() {
  const me = useMe().data
  const discord = useDiscordSettings().data
  const [theme, setTheme] = useThemePreference()
  const [open, setOpen] = useState<'theme' | 'meta-game' | 'discord' | 'password' | null>(null)
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  if (!me) return null
  const admin = isAdmin(me)
  const close = () => setOpen(null)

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
    <Page title={me.username} width="form">
      <div>
        <List label="Account">
          <ListRow
            title="Theme"
            value={
              theme === 'system' ? 'Same as device' : THEMES.find((option) => option.value === theme)?.label
            }
            onSelect={() => setOpen('theme')}
          />
          <ListRow
            title="Meta-game"
            value={me.metaGameOptIn ? 'On' : 'Off'}
            onSelect={() => setOpen('meta-game')}
          />
          {discord?.available && (
            <ListRow
              title="Discord messages"
              value={discord.discordUserId ? 'On' : 'Off'}
              onSelect={() => setOpen('discord')}
            />
          )}
          <ListRow title="Join by QR code" to="/join" />
          {/* Not for an admin: their password is the one in the installation's .env file. */}
          {!admin && <ListRow title="Change my password" onSelect={() => setOpen('password')} />}
          <ListRow
            title={
              <span className="flex items-center gap-2.5">
                <GitHubIcon size={18} />
                Give feedback
              </span>
            }
            href={FEEDBACK_URL}
          />
        </List>
        {/* From `lg` these are in the sidebar. */}
        {admin && (
          <nav aria-label="Admin pages" className="lg:hidden">
            <h2 className="mt-6 mb-1.5 text-[13px] font-normal tracking-normal text-fg-subtle">Admin</h2>
            <List>
              {ADMIN_PAGES.map((page) => (
                <ListRow key={page.path} title={page.label} to={page.path} />
              ))}
            </List>
          </nav>
        )}
        <div className="mt-5">
          <Button variant="text" onClick={() => void handleLogout()}>
            Log out
          </Button>
        </div>
      </div>

      {open === 'theme' && (
        <Popup title="Theme" detail="Only on this device." onClose={close}>
          <div className="mt-3 flex flex-col">
            {THEMES.map((option) => (
              <ChoiceRow
                key={option.value}
                checked={option.value === theme}
                onSelect={() => {
                  setTheme(option.value)
                  close()
                }}
              >
                {option.label}
              </ChoiceRow>
            ))}
          </div>
        </Popup>
      )}
      {open === 'meta-game' && <MetaGamePopup optedIn={me.metaGameOptIn} onClose={close} />}
      {open === 'discord' && discord && <DiscordPopup savedId={discord.discordUserId} onClose={close} />}
      {open === 'password' && <ChangePasswordPopup onClose={close} />}
    </Page>
  )
}
