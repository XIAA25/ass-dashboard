import type { ReactNode } from 'react'
import {
  AchievementsIcon,
  ActivitiesIcon,
  BoardIcon,
  BrandingIcon,
  DinnerIcon,
  GachaIcon,
  ItemsIcon,
  PlayersIcon,
  SettingsIcon,
} from './ui'

/** A page in the navigation: the sidebar, the bar at the bottom and the Account page all read these lists. */
export interface NavPage {
  path: string
  label: string
  icon: (props: { size?: number }) => ReactNode
  /** Only for players who take part in the meta-game. */
  metaGame?: boolean
}

export const PLAYER_PAGES: NavPage[] = [
  { path: '/', label: 'Board', icon: BoardIcon },
  { path: '/dinner', label: 'Dinner', icon: DinnerIcon },
  { path: '/achievements', label: 'Achievements', icon: AchievementsIcon, metaGame: true },
  { path: '/gacha', label: 'Gacha', icon: GachaIcon, metaGame: true },
]

export const ADMIN_PAGES: NavPage[] = [
  { path: '/admin/activities', label: 'Activities', icon: ActivitiesIcon },
  { path: '/admin/achievements', label: 'Achievements', icon: AchievementsIcon },
  { path: '/admin/items', label: 'Items', icon: ItemsIcon },
  { path: '/admin/players', label: 'Players', icon: PlayersIcon },
  { path: '/admin/settings', label: 'Settings', icon: SettingsIcon },
  { path: '/admin/branding', label: 'Branding', icon: BrandingIcon },
]

/** Where people leave feedback: a new issue in the stack repository. It needs a GitHub account, and is public. */
export const FEEDBACK_URL = 'https://github.com/XIAA25/arcade-scheduling-system/issues/new'
