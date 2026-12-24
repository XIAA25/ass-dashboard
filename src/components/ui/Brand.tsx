import { DEFAULT_LOGO_PATH } from '../../theme/defaultLogo'

/** The arcade's logo (the default one until it has its own) and name: on top of the sidebar, and large on the login screen. */
export function BrandMark({
  name,
  logoUrl,
  size = 'md',
}: {
  name: string
  logoUrl: string | null
  size?: 'md' | 'lg'
}) {
  const large = size === 'lg'
  return (
    <span className={`flex max-w-full min-w-0 ${large ? 'flex-col gap-5' : 'items-center gap-2.5'}`}>
      {logoUrl ? (
        <img
          src={logoUrl}
          alt=""
          className={`shrink-0 object-contain object-left ${large ? 'h-14 max-w-40 self-start' : 'h-7 max-w-16'}`}
        />
      ) : (
        <DefaultLogo className={large ? 'h-[50px] self-start' : 'h-5'} />
      )}
      {/* The sidebar has one line; the login screen has room for a long name on two. */}
      <span
        className={`min-w-0 font-medium ${
          large ? 'text-3xl leading-tight tracking-[-0.03em] wrap-break-word' : 'truncate text-[15px]'
        }`}
      >
        {name}
      </span>
    </span>
  )
}

/** Sharpest at a height that is a multiple of 10 px: every pixel of the drawing is then as large as the others. */
export function DefaultLogo({ className }: { className: string }) {
  return (
    <svg
      viewBox="0 0 11 10"
      aria-hidden="true"
      data-default-logo
      shapeRendering="crispEdges"
      className={`shrink-0 fill-primary ${className}`}
    >
      <path d={DEFAULT_LOGO_PATH} />
    </svg>
  )
}
