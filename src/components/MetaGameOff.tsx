import { useState } from 'react'
import { MetaGamePopup } from './MetaGamePopup'
import { Button } from './ui'

/** Instead of the gacha or the achievements, for a player who doesn't take part: one line, and the way to change that. */
export function MetaGameOff({ what }: { what: string }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="flex flex-col items-start gap-5">
      <p className="text-[15px] text-fg-muted">The meta-game is off, so there {what} for now.</p>
      <Button onClick={() => setOpen(true)}>Turn on the meta-game</Button>
      {open && <MetaGamePopup optedIn={false} onClose={() => setOpen(false)} />}
    </div>
  )
}
