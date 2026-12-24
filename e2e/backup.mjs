// End-to-end test of downloading a backup, in a real browser against the running stack.
//
//   BASE_URL=http://localhost:8081 npm run e2e:backup      (a test stack)
//
// Whether the file can be restored is tested in the stack repository (e2e/backup_e2e.py): that replaces the database.

import { chromium } from 'playwright'
import { readFileSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { adminCredentials, BASE, check, finish, logIn, outDir, RUN } from './lib.mjs'

const OUT = outDir('backup')
const browser = await chromium.launch()
const admin = adminCredentials()

try {
  console.log(`Backup E2E run ${RUN} against ${BASE}`)
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } })
  const page = await context.newPage()
  await logIn(page, admin.username, admin.password)
  await page.goto(`${BASE}/admin/settings/backup`)
  const button = page.getByRole('button', { name: 'Download a backup' })
  const [download] = await Promise.all([page.waitForEvent('download'), button.click()])
  const name = download.suggestedFilename()
  check(
    'the file is named after the moment',
    /^arcade-backup-\d{4}-\d{2}-\d{2}-\d{4}\.dump$/.test(name),
    name,
  )
  const path = join(OUT, 'backup.dump')
  await download.saveAs(path)
  const content = readFileSync(path)
  // It holds the stack's accounts: not something to leave behind in a report.
  rmSync(path)
  check(
    'it is a PostgreSQL backup',
    content.subarray(0, 5).toString() === 'PGDMP',
    `${content.length} bytes: ${content.subarray(0, 5)}`,
  )
  await page.getByText(`Downloaded as ${name}`).waitFor()
  await page.getByText(`Downloaded as ${name}`).scrollIntoViewIfNeeded()
  await page.screenshot({ path: join(OUT, 'desktop-light.png') })

  await page.emulateMedia({ colorScheme: 'dark' })
  await page.setViewportSize({ width: 390, height: 844 })
  await page.route('**/api/admin/backup', (route) => route.fulfill({ status: 500, body: '' }))
  await button.click()
  const problem = page.getByRole('alert')
  await problem.waitFor()
  check(
    'a failure is shown, without claiming a download',
    (await problem.innerText()).includes('unexpected problem') &&
      (await page.getByText('Downloaded as').count()) === 0 &&
      (await button.isEnabled()),
    await problem.innerText(),
  )
  await button.scrollIntoViewIfNeeded()
  await page.screenshot({ path: join(OUT, 'phone-failure-dark.png') })
} catch (error) {
  check('the E2E script ran to the end', false, error instanceof Error ? error.message : String(error))
  for (const context of browser.contexts()) {
    for (const page of context.pages()) {
      await page.screenshot({ path: join(OUT, 'failure.png'), fullPage: true }).catch(() => {})
    }
  }
} finally {
  await browser.close()
}

process.exit(finish('BACKUP E2E', OUT))
