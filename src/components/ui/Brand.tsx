/**
 * The arcade's mark: its logo, or the first letter of its name on a primary tile when it has none. With the name
 * beside it in the header and on the login screen.
 */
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
    <span className="flex max-w-full min-w-0 items-center gap-2.5">
      {logoUrl ? (
        <img
          src={logoUrl}
          alt=""
          className={`${large ? 'h-14 max-w-40' : 'h-7 max-w-28'} shrink-0 object-contain`}
        />
      ) : (
        <span
          aria-hidden="true"
          className={`inline-flex shrink-0 items-center justify-center bg-primary font-medium text-on-primary ${
            large ? 'size-14 rounded-xl text-2xl' : 'size-7 rounded-md text-sm'
          }`}
        >
          {name.trim().charAt(0).toUpperCase() || 'A'}
        </span>
      )}
      {/* The header has one line; the login screen has room for a long name on two. */}
      <span
        className={`min-w-0 font-medium ${large ? 'text-3xl leading-tight wrap-break-word' : 'truncate text-[15px]'}`}
      >
        {name}
      </span>
    </span>
  )
}
