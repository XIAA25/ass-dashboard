import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Link } from 'react-router'
import { toUserMessage } from '../api/errors'
import { gachaKeys, updateRarities, useRarities } from '../api/gacha'
import type { Rarity } from '../api/types'
import {
  ArrowDownIcon,
  ArrowUpIcon,
  Button,
  Card,
  ErrorMessage,
  IconButton,
  ListRow,
  RarityLabel,
  Spinner,
  TextField,
} from '../components/ui'
import { ALWAYS, parsePercent, percentText } from '../gacha/chances'
import { RaritySheet, type RarityDraft } from './RaritySheet'

const MAX_RARITIES = 20
const WHOLE_NUMBER = /^\d+$/

/** All rarities in one form (DESIGN.md, Manage items): saved together, because their pull chances add up to 100%. */
export function AdminRaritiesPage() {
  const rarities = useRarities()
  return (
    <div className="flex max-w-[720px] flex-col gap-5">
      <div className="flex flex-col gap-1">
        <Link to="/admin/items" className="text-[13px] font-semibold text-secondary-ink hover:underline">
          All rarities
        </Link>
        <h1 className="text-[28px] font-bold">Change the rarities</h1>
        <p className="text-[15px] text-fg-muted">
          From the most common to the rarest. Nothing changes until you save.
        </p>
      </div>
      {rarities.isPending && <Spinner label="Loading the rarities…" />}
      {rarities.error && <ErrorMessage>{toUserMessage(rarities.error)}</ErrorMessage>}
      {rarities.data && <RaritiesForm saved={rarities.data} />}
    </div>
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
    <>
      <Card className="flex flex-col gap-4">
        <ol aria-label="Rarities" className="flex flex-col divide-y divide-border">
          {drafts.map((draft, index) => {
            const name = draft.name.trim() || 'New rarity'
            return (
              <ListRow
                key={draft.key}
                title={<RarityLabel rarity={{ ...draft, name }} />}
                detail={`Creation up to ${draft.maxCreationChance || '?'}% · duplicate pays ${draft.duplicateCoins || '?'}`}
                onSelect={() => setEditingKey(draft.key)}
                trailing={
                  <div className="flex shrink-0 items-end">
                    <div className="w-20">
                      <TextField
                        id={`rarity-pull-${draft.key}`}
                        label="Pull %"
                        aria-label={`Pull chance of ${name}`}
                        inputMode="decimal"
                        autoComplete="off"
                        size={1}
                        aria-invalid={chances[index] === null}
                        value={draft.pullChance}
                        onChange={(event) => change(draft.key, { pullChance: event.target.value })}
                      />
                    </div>
                    <div className="flex flex-col sm:flex-row">
                      <IconButton
                        label={`Move ${name} up`}
                        disabled={index === 0}
                        onClick={() => move(index, index - 1)}
                      >
                        <ArrowUpIcon />
                      </IconButton>
                      <IconButton
                        label={`Move ${name} down`}
                        disabled={index === drafts.length - 1}
                        onClick={() => move(index, index + 1)}
                      >
                        <ArrowDownIcon />
                      </IconButton>
                    </div>
                  </div>
                }
              />
            )
          })}
        </ol>
        {drafts.length < MAX_RARITIES && (
          <Button variant="secondary" onClick={add}>
            Add a rarity
          </Button>
        )}
        <p
          role="status"
          className={`text-[15px] font-semibold ${total === ALWAYS ? 'text-fg' : 'text-danger-ink'}`}
        >
          The pull chances add up to {percentText(total)}%
          {total !== ALWAYS && `. ${difference(total)} to reach 100%.`}
        </p>
        {incomplete && (
          <p className="text-[13px] text-danger-ink">
            {incomplete.name.trim() || 'The new rarity'} has a field that is empty or not right.
          </p>
        )}
        {error !== null && <ErrorMessage>{toUserMessage(error)}</ErrorMessage>}
        <Button
          size="lg"
          disabled={busy || total !== ALWAYS || incomplete !== undefined}
          onClick={() => void save()}
        >
          Save the rarities
        </Button>
        {savedMessage && (
          <p className="text-[13px] font-medium text-fg-muted">Saved. It counts from now on.</p>
        )}
      </Card>
      {edited && (
        <RaritySheet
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
    </>
  )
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
