// End-to-end test of a player switching the meta-game on and off, in a real browser against the running stack.
//
//   BASE_URL=http://localhost:8081 npm run e2e:meta-game      (a test stack)

import { chromium } from 'playwright'
import { join } from 'node:path'
import { BASE, check, finish, outDir, RUN } from './lib.mjs'

const OUT = outDir('meta-game')

const browser = await chromium.launch()

try {
  console.log(`Meta-game E2E run ${RUN} against ${BASE}`)
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, colorScheme: 'dark' })
  await context.request.post(`${BASE}/api/authentication/register`, {
    data: { username: `m${RUN}`, password: 'player-password', metaGameOptIn: true },
  })
  const optedIn = async () => (await (await context.request.get(`${BASE}/api/users/me`)).json()).metaGameOptIn
  const page = await context.newPage()
  const sheet = page.getByRole('dialog', { name: 'Meta-game' })
  const openSheet = async () => {
    await page.getByRole('button', { name: 'Account' }).click()
    await page.getByRole('menuitem', { name: 'Meta-game' }).click()
    await sheet.waitFor()
  }
  const load = async () => {
    await page.goto(`${BASE}/`)
    await page.getByRole('region', { name: 'Your status' }).waitFor()
  }

  await load()
  await openSheet()
  check(
    'chosen at registration: it is on, and can only be turned off',
    (await sheet.getByRole('button', { name: 'Turn off' }).count()) === 1 &&
      (await sheet.getByRole('button', { name: 'Turn on' }).count()) === 0,
    await sheet.innerText(),
  )
  await page.screenshot({ path: join(OUT, 'phone-on-dark.png') })

  await sheet.getByRole('button', { name: 'Turn off' }).click()
  await sheet.waitFor({ state: 'hidden' })
  check('turning it off is saved', (await optedIn()) === false, await optedIn())
  await openSheet()
  check(
    'without a reload the sheet says it is off',
    (await sheet.getByRole('button', { name: 'Turn on' }).count()) === 1,
    await sheet.innerText(),
  )

  // Before loading the page: colours fade when the theme changes, which would blur the screenshot.
  await page.emulateMedia({ colorScheme: 'light' })
  await page.setViewportSize({ width: 1280, height: 900 })
  await load()
  await openSheet()
  check(
    'it is still off after a reload',
    (await sheet.getByRole('button', { name: 'Turn on' }).count()) === 1,
    await sheet.innerText(),
  )
  await page.screenshot({ path: join(OUT, 'desktop-off-light.png') })

  await sheet.getByRole('button', { name: 'Turn on' }).click()
  await sheet.waitFor({ state: 'hidden' })
  check('turning it on again is saved', (await optedIn()) === true, await optedIn())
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

process.exit(finish('META-GAME E2E', OUT))
