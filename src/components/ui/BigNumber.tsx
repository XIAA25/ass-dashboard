import { IconButton } from './Button'

/** Longer numbers are smaller, so seven digits still fit a phone. */
function figureSize(digits: number, small: boolean): string {
  if (small) return digits <= 5 ? 'text-[60px]' : 'text-[48px]'
  if (digits <= 3) return 'text-[104px]'
  if (digits === 4) return 'text-[68px] sm:text-[88px]'
  return 'text-[48px] sm:text-[60px]'
}

/**
 * One large number to type, when it is what the screen is about (DESIGN.md): how many pulls, how many coins. A string, so
 * it can be emptied while typing.
 */
export function BigNumber({
  label,
  value,
  min = 1,
  max,
  onChange,
  steps,
  small = false,
}: {
  label: string
  value: string
  min?: number
  max: number
  onChange: (value: string) => void
  /** Labels of a minus and a plus beside it. */
  steps?: { less: string; more: string }
  /** For a popup. */
  small?: boolean
}) {
  const number = Number(value)
  const step = (by: number) => onChange(String(Math.min(max, Math.max(min, number + by))))
  return (
    // One height for every size of figure, so nothing below it moves while typing.
    <div className={`flex items-center justify-center gap-1 sm:gap-5 ${small ? 'h-16' : 'h-[104px]'}`}>
      {steps && (
        <IconButton label={steps.less} type="button" disabled={number <= min} onClick={() => step(-1)}>
          <span aria-hidden="true" className="text-2xl leading-none">
            −
          </span>
        </IconButton>
      )}
      <input
        type="number"
        inputMode="numeric"
        step={1}
        min={min}
        max={max}
        aria-label={label}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        style={{ width: `${Math.max(2, value.length) + 0.3}ch` }}
        className={`bare-number h-full min-w-0 rounded-none border-0 bg-transparent p-0 outline-none focus-visible:shadow-[0_2px_0_var(--brand-secondary)] text-center leading-none tracking-[-0.05em] tabular-nums ${figureSize(value.length, small)}`}
      />
      {steps && (
        <IconButton label={steps.more} type="button" disabled={number >= max} onClick={() => step(1)}>
          <span aria-hidden="true" className="text-2xl leading-none">
            +
          </span>
        </IconButton>
      )}
    </div>
  )
}
