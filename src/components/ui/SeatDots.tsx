/** One dot per seat: filled = taken (playing or offered), ring = free. Readable across the room. */
export function SeatDots({ taken, capacity }: { taken: number; capacity: number }) {
  const shown = Math.min(capacity, 8)
  return (
    <span
      role="img"
      aria-label={`${Math.min(taken, capacity)} of ${capacity} seats taken`}
      className="flex items-center gap-1.5"
    >
      {Array.from({ length: shown }, (_, index) => (
        <span
          key={index}
          className={`size-2.5 rounded-full ${index < taken ? 'bg-primary' : 'border-2 border-border-strong'}`}
        />
      ))}
      {capacity > shown && <span className="text-xs text-fg-subtle">+{capacity - shown}</span>}
    </span>
  )
}
