/** Initials in a circle. The logged-in player's own avatar is tinted with the secondary colour. */
export function Avatar({ name, me = false, size = 32 }: { name: string; me?: boolean; size?: number }) {
  return (
    <span
      aria-hidden="true"
      style={{ width: size, height: size, fontSize: Math.round(size * 0.38) }}
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-display font-semibold uppercase ${
        me ? 'bg-secondary-soft text-secondary-ink' : 'bg-surface-2 text-fg-muted'
      }`}
    >
      {initials(name)}
    </span>
  )
}

function initials(name: string): string {
  const parts = name.split(/[\s._-]+/).filter(Boolean)
  return parts.length > 1 ? parts[0][0] + parts[1][0] : name.slice(0, 2)
}
