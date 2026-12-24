import type { ReactNode } from 'react'

/** Inline stroke icons (DESIGN.md: never emoji). They take the text colour; decorative unless labelled. */

type IconProps = { size?: number; className?: string }

function Svg({ size = 20, className = '', children }: IconProps & { children: ReactNode }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      {children}
    </svg>
  )
}

export const CloseIcon = (props: IconProps) => (
  <Svg {...props}>
    <path d="M6 6l12 12M18 6L6 18" />
  </Svg>
)

export const ArrowUpIcon = (props: IconProps) => (
  <Svg {...props}>
    <path d="M12 19V5M5 12l7-7 7 7" />
  </Svg>
)

export const ChevronRightIcon = (props: IconProps) => (
  <Svg {...props}>
    <path d="M9 6l6 6-6 6" />
  </Svg>
)

export const ChevronDownIcon = (props: IconProps) => (
  <Svg {...props}>
    <path d="M6 9l6 6 6-6" />
  </Svg>
)

export const CheckIcon = (props: IconProps) => (
  <Svg {...props}>
    <path d="M5 12.5l4.5 4.5L19 7.5" />
  </Svg>
)

/** Up and down: the row can be moved from here. */
export const GripIcon = (props: IconProps) => (
  <Svg {...props}>
    <path d="M5 9h14M5 15h14" />
  </Svg>
)

// The pages in the navigation.

export const BoardIcon = (props: IconProps) => (
  <Svg {...props}>
    <rect x="3" y="3" width="7" height="8" rx="2" />
    <rect x="14" y="3" width="7" height="5" rx="2" />
    <rect x="3" y="15" width="7" height="6" rx="2" />
    <rect x="14" y="12" width="7" height="9" rx="2" />
  </Svg>
)

export const DinnerIcon = (props: IconProps) => (
  <Svg {...props}>
    <path d="M7 3v18M4 3v5a3 3 0 0 0 6 0V3M17 21v-7M17 14c-2 0-3-2-3-5.5S15.5 3 17 3z" />
  </Svg>
)

export const AchievementsIcon = (props: IconProps) => (
  <Svg {...props}>
    <path d="M8 4h8v6a4 4 0 0 1-8 0zM8 6H4c0 3 1.5 5 4 5M16 6h4c0 3-1.5 5-4 5M12 14v4M8 20h8" />
  </Svg>
)

export const GachaIcon = (props: IconProps) => (
  <Svg {...props}>
    <circle cx="12" cy="10" r="7" />
    <path d="M5 10h14M8 17l-1 4h10l-1-4" />
  </Svg>
)

export const ActivitiesIcon = (props: IconProps) => (
  <Svg {...props}>
    <circle cx="12" cy="6" r="3" />
    <path d="M12 9v7M4 16h16v4H4z" />
  </Svg>
)

export const ItemsIcon = (props: IconProps) => (
  <Svg {...props}>
    <rect x="3" y="4" width="18" height="16" rx="3" />
    <circle cx="9" cy="10" r="2" />
    <path d="M4 18l5-4 3 2 4-4 5 5" />
  </Svg>
)

export const PlayersIcon = (props: IconProps) => (
  <Svg {...props}>
    <circle cx="9" cy="8" r="3.5" />
    <path d="M2.5 20c.7-3.5 3-5.5 6.5-5.5s5.8 2 6.5 5.5M16 5a3.5 3.5 0 0 1 0 6.5M18 15c2 .8 3 2.5 3.5 5" />
  </Svg>
)

export const SettingsIcon = (props: IconProps) => (
  <Svg {...props}>
    <path d="M4 7h10M18 7h2M4 17h2M10 17h10" />
    <circle cx="16" cy="7" r="2" />
    <circle cx="8" cy="17" r="2" />
  </Svg>
)

export const BrandingIcon = (props: IconProps) => (
  <Svg {...props}>
    <path d="M4 20c0-3 1-5 4-5 2 0 3 1.5 3 3 0 2-2 2-7 2zM10 15L20 4M13 17l7-13" />
  </Svg>
)

export const AccountIcon = (props: IconProps) => (
  <Svg {...props}>
    <circle cx="12" cy="8" r="4" />
    <path d="M4 21c1-4 4-6 8-6s7 2 8 6" />
  </Svg>
)

// Until the last screen moved to the new design.
export const MoonIcon = (props: IconProps) => (
  <Svg {...props}>
    <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
  </Svg>
)
export const SunIcon = (props: IconProps) => (
  <Svg {...props}>
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
  </Svg>
)
export const DeviceIcon = (props: IconProps) => (
  <Svg {...props}>
    <rect x="3" y="4" width="18" height="12" rx="2" />
    <path d="M8 20h8M12 16v4" />
  </Svg>
)
export const ArrowDownIcon = (props: IconProps) => (
  <Svg {...props}>
    <path d="M12 5v14M5 12l7 7 7-7" />
  </Svg>
)
