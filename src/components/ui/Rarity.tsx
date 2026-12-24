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
      className="rarity inline-flex h-6 max-w-full items-center rounded-full px-2.5 text-xs font-medium"
    >
      <span className="truncate">{rarity.name}</span>
    </span>
  )
}

/** The border around an item's image, in its rarity's colour and effect. */
export function RarityFrame({ rarity, children }: { rarity: RarityLook; children: ReactNode }) {
  return (
    <div {...look(rarity)} className="rarity aspect-square w-full rounded-xl p-[3px]">
      <div className="flex size-full items-center justify-center overflow-hidden rounded-[9px] bg-surface-2">
        {children}
      </div>
    </div>
  )
}
