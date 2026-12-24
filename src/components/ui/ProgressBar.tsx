/** How far something is, as a thin bar (DESIGN.md). The numbers are written next to it, by the screen. */
export function ProgressBar({
  label,
  value,
  max,
  text,
}: {
  label: string
  value: number
  max: number
  /** The progress in words, for a screen reader: "2 of 3 cycles". */
  text: string
}) {
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={Math.min(value, max)}
      aria-valuetext={text}
      className="h-0.5 w-full overflow-hidden bg-border"
    >
      <div className="h-full bg-secondary" style={{ width: `${Math.min(100, (value / max) * 100)}%` }} />
    </div>
  )
}
