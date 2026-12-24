import { useState } from 'react'
import { fetchBackup } from '../api/backup'
import { toUserMessage } from '../api/errors'
import { Button, Card, ErrorMessage } from '../components/ui'
import { fileDate, saveFile } from '../lib/download'

/** Downloads the whole database (DESIGN.md, Admin pages). */
export function BackupCard() {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<unknown>(null)
  const [savedAs, setSavedAs] = useState<string | null>(null)

  async function handleDownload() {
    setBusy(true)
    setError(null)
    setSavedAs(null)
    try {
      const backup = await fetchBackup()
      const name = `arcade-backup-${fileDate(new Date())}.dump`
      saveFile(backup, name)
      setSavedAs(name)
    } catch (failure) {
      setError(failure)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card className="flex max-w-[560px] flex-col gap-5">
      <div className="flex flex-col gap-1">
        <h2 className="text-lg font-semibold">Backup</h2>
        <p className="text-[13px] text-fg-muted">
          One file with everything: accounts, plays, achievements, the gacha with its images, and these
          settings. You can make one during an event.
        </p>
      </div>
      <p className="rounded-xl bg-warning-soft px-3 py-2.5 text-[13px] text-fg">
        Keep it private: it holds every account, with passwords in scrambled form. The .env file is not in it,
        so keep a copy of that too.
      </p>
      {error !== null && <ErrorMessage>{toUserMessage(error)}</ErrorMessage>}
      <Button disabled={busy} onClick={() => void handleDownload()}>
        {busy ? 'Making the backup…' : 'Download a backup'}
      </Button>
      {savedAs && (
        <p role="status" className="text-[13px] font-medium text-fg-muted">
          Downloaded as {savedAs}. The README says how to restore it.
        </p>
      )}
    </Card>
  )
}
