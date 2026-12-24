import type { CSSProperties, ReactNode } from 'react'
import type { RarityEffect } from '../../api/types'
import { textColorOn } from '../../theme/branding'

/** What a rarity looks like. The colour is the admin's, so the text on it is dark or white, whichever reads best. */
export interface RarityLook {
  name: string
  color: string
  effect: RarityEffect
}

function look({ color, effect }: RarityLook) {
  return {
    'data-effect': effect,
    style: { '--rarity': color, '--on-rarity': textColorOn(color) } as CSSProperties,
  }
}

/** A rarity's name on its colour, with its effect (DESIGN.md, Rarities). */
export function RarityLabel({ rarity }: { rarity: RarityLook }) {
  return (
    <span
      {...look(rarity)}
      className="rarity inline-flex h-6 max-w-full items-center rounded-full px-2.5 align-middle text-xs font-medium"
    >
      <span className="truncate">{rarity.name}</span>
    </span>
  )
}

/**
 * An item's image: a square as wide as its container, cropped, without a border. Only the rarity's effect shows around it.
 */
export function ItemImage({
  rarity,
  src,
  alt = '',
  placeholder,
}: {
  rarity: RarityLook
  /** Null while there is none: an empty square. */
  src: string | null
  /** Leave it out where the name stands beside it. */
  alt?: string
  /** What stands in an empty square. */
  placeholder?: string
}) {
  return (
    <span {...look(rarity)} className="item-image block aspect-square w-full">
      {src ? (
        <img src={src} alt={alt} loading="lazy" className="size-full rounded-xl bg-surface-2 object-cover" />
      ) : (
        <span className="flex size-full items-center justify-center rounded-xl bg-surface-2 text-3xl text-fg-subtle">
          {placeholder}
        </span>
      )}
    </span>
  )
}

/** Until the last screen moved to the new design: `ItemImage` replaces it. */
export function RarityFrame({ rarity, children }: { rarity: RarityLook; children: ReactNode }) {
  return (
    <div {...look(rarity)} className="rarity aspect-square w-full rounded-xl p-[3px]">
      <div className="flex size-full items-center justify-center overflow-hidden rounded-[9px] bg-surface-2">
        {children}
      </div>
    </div>
  )
}
