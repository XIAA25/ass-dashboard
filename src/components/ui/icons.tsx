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

export const MinusIcon = (props: IconProps) => (
  <Svg {...props}>
    <path d="M5 12h14" />
  </Svg>
)

export const PlusIcon = (props: IconProps) => (
  <Svg {...props}>
    <path d="M5 12h14M12 5v14" />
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

/** For a link that leaves the app. */
export const LeavesAppIcon = (props: IconProps) => (
  <Svg {...props}>
    <path d="M7 17L17 7M9 7h8v8" />
  </Svg>
)

/** GitHub's own mark, only for links to GitHub. It is a filled shape: a logo is not redrawn in our strokes. */
export const GitHubIcon = ({ size = 20 }: IconProps) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
    <path d="M6.766 11.328c-2.063-.25-3.516-1.734-3.516-3.656 0-.781.281-1.625.75-2.188-.203-.515-.172-1.609.063-2.062.625-.078 1.468.25 1.968.703.594-.187 1.219-.281 1.985-.281.765 0 1.39.094 1.953.265.484-.437 1.344-.765 1.969-.687.218.422.25 1.515.046 2.047.5.593.766 1.39.766 2.203 0 1.922-1.453 3.375-3.547 3.64.531.344.89 1.094.89 1.954v1.625c0 .468.391.734.86.547C13.781 14.359 16 11.53 16 8.03 16 3.61 12.406 0 7.984 0 3.563 0 0 3.61 0 8.031a7.88 7.88 0 0 0 5.172 7.422c.422.156.828-.125.828-.547v-1.25c-.219.094-.5.156-.75.156-1.031 0-1.64-.562-2.078-1.609-.172-.422-.36-.672-.719-.719-.187-.015-.25-.093-.25-.187 0-.188.313-.328.625-.328.453 0 .844.281 1.25.86.313.452.64.655 1.031.655s.641-.14 1-.5c.266-.265.47-.5.657-.656" />
  </svg>
)
