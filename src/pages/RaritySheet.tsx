import type { CSSProperties } from 'react'
import { counted } from '../achievements/words'
import { useBranding } from '../api/branding'
import type { Rarity, RarityEffect } from '../api/types'
import {
  Button,
  ColorField,
  NumberField,
  RarityFrame,
  RarityLabel,
  SelectField,
  Sheet,
  TextField,
} from '../components/ui'
import { brandVariables, DEFAULT_BRANDING } from '../theme/branding'

/** A rarity while it is edited: the numbers as typed, so a field can be emptied. */
export interface RarityDraft extends Pick<
  Rarity,
  'name' | 'color' | 'effect' | 'items' | 'waitingCreations'
> {
  /** Stable while editing: a new rarity has no id yet. */
  key: string
  id: number | null
  /** Percentages. */
  pullChance: string
  maxCreationChance: string
  duplicateCoins: string
}

const EFFECTS: { value: RarityEffect; label: string }[] = [
  { value: 'NONE', label: 'None' },
  { value: 'SHINE', label: 'Shine' },
  { value: 'GLOW', label: 'Glow' },
  { value: 'RAINBOW', label: 'Rainbow' },
]

const EFFECT_HINTS: Record<RarityEffect, string> = {
  NONE: 'Only the colour.',
  SHINE: 'A streak of light crosses it now and then.',
  GLOW: 'A soft glow in its colour.',
  RAINBOW: 'Shifting colours instead of its own.',
}

/** One rarity of the form behind it: every change goes there at once, and is stored when that form is saved. */
export function RaritySheet({
  rarity,
  last,
  onChange,
  onRemove,
  onClose,
}: {
  rarity: RarityDraft
  /** The only one left: at least one has to stay. */
  last: boolean
  onChange: (changes: Partial<RarityDraft>) => void
  onRemove: () => void
  onClose: () => void
}) {
  const branding = useBranding().data ?? DEFAULT_BRANDING
  const name = rarity.name.trim() || 'New rarity'

  return (
    <Sheet
      title={rarity.id === null ? 'Add a rarity' : `Edit ${name}`}
      label={rarity.id === null ? 'Add a rarity' : 'Edit the rarity'}
      onClose={onClose}
      footer={
        <>
          <Button size="lg" onClick={onClose}>
            Done
          </Button>
          <Button variant="danger" size="lg" disabled={last || rarity.items > 0} onClick={onRemove}>
            Remove this rarity
          </Button>
          {rarity.items > 0 && (
            <p className="text-center text-[13px] text-fg-subtle">
              It still has {rarity.items}{' '}
              {rarity.items === 1 ? 'item. Move or delete it' : 'items. Move or delete them'} first.
            </p>
          )}
          {!last && rarity.items === 0 && rarity.waitingCreations > 0 && (
            <p className="text-center text-[13px] text-danger-ink">
              Players have {counted(rarity.waitingCreations, 'creation', 'creations')} of it waiting. Removing
              it loses {rarity.waitingCreations === 1 ? 'it' : 'them'}, without compensation.
            </p>
          )}
        </>
      }
    >
      <div className="flex flex-col gap-5 pb-2">
        <section aria-label="Preview" className="grid grid-cols-2 gap-3">
          {(['light', 'dark'] as const).map((theme) => (
            <div
              key={theme}
              data-theme={theme}
              style={brandVariables(branding.primaryColor, branding.secondaryColor) as CSSProperties}
              className="flex flex-col items-center gap-3 rounded-2xl border border-border bg-surface p-3 text-fg"
            >
              <div className="w-16">
                <RarityFrame rarity={{ ...rarity, name }}>
                  <span className="text-[13px] text-fg-subtle">Item</span>
                </RarityFrame>
              </div>
              <RarityLabel rarity={{ ...rarity, name }} />
            </div>
          ))}
        </section>
        <TextField
          id="rarity-name"
          label="Name"
          value={rarity.name}
          maxLength={30}
          autoComplete="off"
          onChange={(event) => onChange({ name: event.target.value })}
        />
        <ColorField
          id="rarity-color"
          label="Colour"
          value={rarity.color}
          onChange={(color) => onChange({ color })}
        />
        <SelectField
          id="rarity-effect"
          label="Effect"
          options={EFFECTS}
          hint={EFFECT_HINTS[rarity.effect]}
          value={rarity.effect}
          onChange={(event) => onChange({ effect: event.target.value as RarityEffect })}
        />
        <TextField
          id="rarity-creation"
          label="Maximum creation chance (%)"
          hint="0 to 100. The chance that a pull of this rarity is a creation once players have found all its items. It is lower while some are still unfound. With no items, every pull is one."
          inputMode="decimal"
          autoComplete="off"
          value={rarity.maxCreationChance}
          onChange={(event) => onChange({ maxCreationChance: event.target.value })}
        />
        <NumberField
          id="rarity-duplicate"
          label="A duplicate pays"
          unit={branding.currencyName}
          hint="0 to 1,000,000."
          min={0}
          max={1000000}
          value={rarity.duplicateCoins}
          onChange={(event) => onChange({ duplicateCoins: event.target.value })}
        />
      </div>
    </Sheet>
  )
}
