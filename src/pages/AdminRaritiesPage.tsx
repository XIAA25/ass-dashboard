import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { toUserMessage } from '../api/errors'
import { gachaKeys, updateRarities, useRarities } from '../api/gacha'
import type { Rarity } from '../api/types'
import { Button, ErrorMessage, Page, PercentField, RarityLabel, ReorderList, Spinner } from '../components/ui'
import { ALWAYS, parsePercent, percentText } from '../gacha/chances'
import { RarityPopup, type RarityDraft } from './RarityPopup'

const MAX_RARITIES = 20
const WHOLE_NUMBER = /^\d+$/

const BACK = { to: '/admin/items', label: 'Items' }

/** All rarities in one form (DESIGN.md, Lists to manage): saved together, as their pull chances add up to 100%. */
export function AdminRaritiesPage() {
  const rarities = useRarities()
  if (rarities.data) return <RaritiesForm saved={rarities.data} />
  return (
    <Page title="Rarities" back={BACK}>
      {rarities.error ? (
        <ErrorMessage>{toUserMessage(rarities.error)}</ErrorMessage>
      ) : (
        <Spinner label="Loading the rarities…" />
      )}
    </Page>
  )
}

function RaritiesForm({ saved }: { saved: Rarity[] }) {
  const queryClient = useQueryClient()
  // Taken once: a refresh in the background must not undo what the admin is typing.
  const [drafts, setDrafts] = useState(() => saved.map(toDraft))
  const [editingKey, setEditingKey] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<unknown>(null)
  const [savedMessage, setSavedMessage] = useState(false)

  const edited = drafts.find((draft) => draft.key === editingKey)
  const chances = drafts.map((draft) => parsePercent(draft.pullChance))
  const total = chances.reduce<number>((sum, chance) => sum + (chance ?? 0), 0)
  const incomplete = drafts.find((draft) => !isComplete(draft))

  function replace(next: RarityDraft[]) {
    setDrafts(next)
    setSavedMessage(false)
  }

  function change(key: string, changes: Partial<RarityDraft>) {
    replace(drafts.map((draft) => (draft.key === key ? { ...draft, ...changes } : draft)))
  }

  function move(index: number, to: number) {
    const next = [...drafts]
    next.splice(to, 0, ...next.splice(index, 1))
    replace(next)
  }

  function add() {
    const draft: RarityDraft = {
      key: crypto.getRandomValues(new Uint32Array(2)).join('-'),
      id: null,
      items: 0,
      waitingCreations: 0,
      name: '',
      color: '#8a8f98',
      effect: 'NONE',
      pullChance: '0',
      maxCreationChance: '10',
      duplicateCoins: '0',
    }
    replace([...drafts, draft])
    setEditingKey(draft.key)
  }

  async function save() {
    setBusy(true)
    setError(null)
    try {
      const updated = await updateRarities(
        drafts.map(({ id, name, color, effect, pullChance, maxCreationChance, duplicateCoins }) => ({
          id,
          name,
          color,
          effect,
          pullChance: parsePercent(pullChance) ?? 0,
          maxCreationChance: parsePercent(maxCreationChance) ?? 0,
          duplicateCoins: Number(duplicateCoins),
        })),
      )
      queryClient.setQueryData(gachaKeys.rarities, updated)
      void queryClient.invalidateQueries({ queryKey: gachaKeys.settings })
      void queryClient.invalidateQueries({ queryKey: gachaKeys.mine })
      setDrafts(updated.map(toDraft))
      setSavedMessage(true)
    } catch (failure) {
      setError(failure)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Page
      title="Rarities"
      back={BACK}
      action={
        drafts.length < MAX_RARITIES && (
          <Button variant="add" onClick={add}>
            Add a rarity
          </Button>
        )
      }
    >
      <div>
        <ReorderList
          label="Rarities"
          lines
          items={drafts.map((draft) => ({ id: draft.key, name: nameOf(draft), draft }))}
          onMove={move}
        >
          {({ draft, name }, index) => (
            <>
              <button
                type="button"
                onClick={() => setEditingKey(draft.key)}
                className="-mx-2 flex min-h-11 min-w-0 flex-1 items-center rounded-lg px-2 text-left hover:bg-surface-2"
              >
                <RarityLabel rarity={{ ...draft, name }} />
              </button>
              <PercentField
                label={`Pull chance of ${name}`}
                aria-invalid={chances[index] === null}
                value={draft.pullChance}
                onChange={(event) => change(draft.key, { pullChance: event.target.value })}
              />
            </>
          )}
        </ReorderList>
        <div className="mt-6 flex flex-col gap-4">
          {error !== null && <ErrorMessage>{toUserMessage(error)}</ErrorMessage>}
          <div className="flex flex-wrap items-center gap-x-[22px] gap-y-2">
            <Button
              disabled={busy || total !== ALWAYS || incomplete !== undefined}
              onClick={() => void save()}
            >
              Save
            </Button>
            <p
              role="status"
              className={`text-sm ${total === ALWAYS && !incomplete ? 'text-fg-subtle' : 'text-danger-ink'}`}
            >
              {total !== ALWAYS
                ? `Adds up to ${percentText(total)}%. ${difference(total)} to reach 100%.`
                : incomplete
                  ? `${nameOf(incomplete)} has a field that is empty or not right.`
                  : savedMessage
                    ? 'Saved. It counts from now on.'
                    : 'Adds up to 100%'}
            </p>
          </div>
          <p className="text-[13px] text-fg-subtle">From the most common to the rarest.</p>
        </div>
      </div>
      {edited && (
        <RarityPopup
          rarity={edited}
          last={drafts.length === 1}
          onChange={(changes) => change(edited.key, changes)}
          onRemove={() => {
            replace(drafts.filter((draft) => draft.key !== edited.key))
            setEditingKey(null)
          }}
          onClose={() => setEditingKey(null)}
        />
      )}
    </Page>
  )
}

function nameOf(draft: RarityDraft): string {
  return draft.name.trim() || 'New rarity'
}

function toDraft(rarity: Rarity): RarityDraft {
  return {
    ...rarity,
    key: String(rarity.id),
    pullChance: percentText(rarity.pullChance),
    maxCreationChance: percentText(rarity.maxCreationChance),
    duplicateCoins: String(rarity.duplicateCoins),
  }
}

function isComplete(draft: RarityDraft): boolean {
  return (
    draft.name.trim() !== '' &&
    /^#[0-9a-fA-F]{6}$/.test(draft.color) &&
    parsePercent(draft.pullChance) !== null &&
    parsePercent(draft.maxCreationChance) !== null &&
    WHOLE_NUMBER.test(draft.duplicateCoins)
  )
}

function difference(total: number): string {
  return total < ALWAYS ? `Add ${percentText(ALWAYS - total)}%` : `Take away ${percentText(total - ALWAYS)}%`
}
