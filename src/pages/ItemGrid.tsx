import type { ReactNode } from 'react'
import type { RarityLook } from '../components/ui'
import { ItemImage, RarityLabel } from '../components/ui'

export type ImageSize = 'large' | 'medium' | 'small'

/**
 * The two rarest rarities that are shown have the largest images, the next two smaller ones (DESIGN.md, My items). By
 * their order, never by their names: the admin makes the rarities.
 *
 * @param place 0 for the rarest one shown
 */
export function imageSize(place: number): ImageSize {
  return place < 2 ? 'large' : place < 4 ? 'medium' : 'small'
}

// On a phone two or three fill the width of the list (`cqw`: a hundredth of it); wider than that, they have a fixed size.
const WIDTHS: Record<ImageSize, string> = {
  large: 'w-[calc(50cqw-8.5px)] sm:w-[220px]',
  medium: 'w-[calc(50cqw-8.5px)] sm:w-[160px]',
  small: 'w-[calc(33.3cqw-11px)] sm:w-[100px]',
}

/** Rarities under each other, short ones beside each other when they fit. */
export function RaritySections({ children }: { children: ReactNode }) {
  return (
    <div className="@container">
      <div className="flex flex-wrap gap-x-4 gap-y-9 sm:gap-x-16 sm:gap-y-13">{children}</div>
    </div>
  )
}

/** One rarity: its label and how many of it once above its items. */
export function RaritySection({
  rarity,
  detail,
  children,
}: {
  rarity: RarityLook
  detail: string
  children?: ReactNode
}) {
  return (
    <section aria-label={rarity.name} className="max-w-full">
      <h2 className="mb-4 flex items-center gap-2.5 text-[13px] font-normal tracking-normal whitespace-nowrap text-fg-subtle">
        <RarityLabel rarity={rarity} />
        {detail}
      </h2>
      {children}
    </section>
  )
}

/** Items as images with only their name under them. */
export function ItemGrid<Item extends { id: number; name: string; imageUrl: string }>({
  items,
  size,
  rarityOf,
  onOpen,
  children,
}: {
  items: Item[]
  size: ImageSize
  rarityOf: (item: Item) => RarityLook | undefined
  onOpen: (item: Item) => void
  /** A last entry that is not an item. */
  children?: ReactNode
}) {
  return (
    <ul
      aria-label="Items"
      className={`flex flex-wrap gap-y-5 sm:gap-x-[23px] sm:gap-y-6 ${size === 'small' ? 'gap-x-3.5' : 'gap-x-4'}`}
    >
      {items.map((item) => {
        const rarity = rarityOf(item)
        return (
          <li key={item.id} className={WIDTHS[size]}>
            <button
              type="button"
              onClick={() => onOpen(item)}
              className="block w-full rounded-xl text-left text-fg-muted hover:text-fg"
            >
              {rarity && <ItemImage rarity={rarity} src={item.imageUrl} />}
              <span title={item.name} className="mt-2.5 block truncate text-sm">
                {item.name}
              </span>
            </button>
          </li>
        )
      })}
      {children && <li className={WIDTHS[size]}>{children}</li>}
    </ul>
  )
}
