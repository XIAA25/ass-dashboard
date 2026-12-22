/** Opens the restaurant's place on a map, in a new tab. */
export function MapLink({ name, url }: { name: string; url: string }) {
  return (
    <a
      href={url}
      target="_blank"
      rel="noreferrer"
      aria-label={`${name} on the map`}
      className="inline-flex h-11 shrink-0 items-center rounded-md px-2 text-[13px] font-semibold text-secondary-ink hover:underline"
    >
      Map
    </a>
  )
}
