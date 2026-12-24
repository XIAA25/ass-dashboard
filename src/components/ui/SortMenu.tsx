import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { useMediaQuery } from '../../lib/useMediaQuery'
import { ChoiceRow } from './ChoiceRow'
import { CheckIcon, ChevronDownIcon } from './icons'
import { Popup } from './Popup'

/**
 * How a list is sorted, as one quiet word on the line of what it sorts (DESIGN.md). It opens a small menu under it on a
 * computer, a popup on a phone, where a menu would be small and far from the thumb.
 */
export function SortMenu<Value extends string>({
  options,
  value,
  onChange,
}: {
  options: { value: Value; label: string }[]
  value: Value
  onChange: (value: Value) => void
}) {
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const button = useRef<HTMLButtonElement>(null)
  const wide = useMediaQuery('(min-width: 640px)')
  const current = options.find((option) => option.value === value)?.label ?? ''
  const asMenu = open && wide

  useEffect(() => {
    if (!asMenu) return
    root.current?.querySelector<HTMLElement>('[aria-checked="true"]')?.focus()
    const closeOutside = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', closeOutside)
    return () => document.removeEventListener('pointerdown', closeOutside)
  }, [asMenu])

  function choose(chosen: Value) {
    onChange(chosen)
    setOpen(false)
    if (wide) button.current?.focus()
  }

  /** The keys of a menu: arrows move, Escape and Tab close it. */
  function handleKey(event: KeyboardEvent<HTMLElement>) {
    if (event.key === 'Escape' || event.key === 'Tab') {
      setOpen(false)
      button.current?.focus()
      if (event.key === 'Escape') event.preventDefault()
      return
    }
    const step = event.key === 'ArrowDown' ? 1 : event.key === 'ArrowUp' ? -1 : 0
    if (step === 0) return
    event.preventDefault()
    const items = [...event.currentTarget.querySelectorAll<HTMLElement>('[role="menuitemradio"]')]
    const next = items.indexOf(document.activeElement as HTMLElement) + step
    items[(next + items.length) % items.length]?.focus()
  }

  return (
    <div ref={root} className="relative shrink-0">
      <button
        ref={button}
        type="button"
        aria-haspopup={wide ? 'menu' : 'dialog'}
        aria-expanded={open}
        aria-label={`Sort by: ${current}`}
        onClick={() => setOpen((was) => !was)}
        className="flex h-11 items-center gap-[5px] rounded-md text-sm whitespace-nowrap text-fg-subtle transition-colors hover:text-fg aria-expanded:text-fg"
      >
        {current}
        <ChevronDownIcon size={13} />
      </button>
      {asMenu && (
        <div
          role="menu"
          aria-label="Sort by"
          onKeyDown={handleKey}
          className="absolute top-full right-0 z-40 flex w-[220px] flex-col rounded-[14px] bg-surface px-3 py-2 shadow-float"
        >
          {options.map((option) => (
            <button
              key={option.value}
              type="button"
              role="menuitemradio"
              aria-checked={option.value === value}
              tabIndex={-1}
              onClick={() => choose(option.value)}
              className="flex h-11 items-center justify-between rounded-lg px-2 text-left text-[15px] transition-colors hover:bg-surface-2"
            >
              {option.label}
              {option.value === value && <CheckIcon size={14} />}
            </button>
          ))}
        </div>
      )}
      {open && !wide && (
        <Popup title="Sort by" onClose={() => setOpen(false)}>
          <div className="mt-3 flex flex-col">
            {options.map((option) => (
              <ChoiceRow
                key={option.value}
                checked={option.value === value}
                onSelect={() => choose(option.value)}
              >
                {option.label}
              </ChoiceRow>
            ))}
          </div>
        </Popup>
      )}
    </div>
  )
}
