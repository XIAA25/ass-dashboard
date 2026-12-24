import { useState } from 'react'
import { fetchBackup } from '../../api/backup'
import { toUserMessage } from '../../api/errors'
import { Button, ErrorMessage } from '../../components/ui'
import { fileDate, saveFile } from '../../lib/download'

/** Downloads the whole database (DESIGN.md, Settings and branding). */
export function Backup() {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<unknown>(null)
  const [savedAs, setSavedAs] = useState<string | null>(null)

  async function handleDownload() {
    setBusy(true)
    setError(null)
    setSavedAs(null)
    try {
      const file = await fetchBackup()
      const name = `arcade-backup-${fileDate(new Date())}.dump`
      saveFile(file, name)
      setSavedAs(name)
    } catch (failure) {
      setError(failure)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex flex-col gap-4 text-[15px] leading-[1.55] text-fg-muted">
      <p>
        One file with everything: accounts, plays, achievements, the gacha with its images, and these
        settings. You can make one during an event.
      </p>
      <p>
        Keep it private: it holds every account, with passwords in scrambled form. The .env file is not in it,
        so keep a copy of that too.
      </p>
      {error !== null && <ErrorMessage>{toUserMessage(error)}</ErrorMessage>}
      <div className="mt-2 flex flex-wrap items-center gap-x-[22px] gap-y-2">
        <Button disabled={busy} onClick={() => void handleDownload()}>
          {busy ? 'Making the backup…' : 'Download a backup'}
        </Button>
        {savedAs && (
          <p role="status" className="text-sm text-fg-subtle">
            Downloaded as {savedAs}. The README says how to restore it.
          </p>
        )}
      </div>
    </div>
  )
}
