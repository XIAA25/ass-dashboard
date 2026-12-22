// End-to-end test of a player turning Discord messages on and off, in a real browser against the running stack.
//
//   BASE_URL=http://localhost:8081 npm run e2e:discord      (a test stack)
//
// Needs a stack with a DISCORD_BOT_TOKEN (the test stack has a fake one). It sends no message: its player never
// enters a queue. The messages themselves are tested in the backend, against a fake Discord.

import { chromium } from 'playwright'
import { join } from 'node:path'
import { BASE, check, finish, outDir, RUN } from './lib.mjs'

const OUT = outDir('discord')
const DISCORD_ID = '123456789012345678'

const browser = await chromium.launch()

try {
  console.log(`Discord E2E run ${RUN} against ${BASE}`)
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, colorScheme: 'dark' })
  await context.request.post(`${BASE}/api/authentication/register`, {
    data: { username: `d${RUN}`, password: 'player-password', metaGameOptIn: false },
  })
  const page = await context.newPage()
  const sheet = page.getByRole('dialog', { name: 'Discord messages' })
  const field = sheet.getByLabel('Your Discord user ID')
  const openSheet = async () => {
    await page.getByRole('button', { name: 'Account' }).click()
    await page.getByRole('menuitem', { name: 'Discord messages' }).click()
    await sheet.waitFor()
  }
  const load = async () => {
    await page.goto(`${BASE}/`)
    await page.getByRole('region', { name: 'Your status' }).waitFor()
  }

  await load()
  await openSheet()
  check(
    'messages are off at first: nothing to turn off, nothing to save',
    (await sheet.getByRole('button', { name: 'Turn off' }).count()) === 0 &&
      (await sheet.getByRole('button', { name: 'Turn on' }).isDisabled()),
    await sheet.innerText(),
  )
  await page.screenshot({ path: join(OUT, 'phone-off-dark.png') })

  await field.fill('my_username')
  await sheet.getByRole('button', { name: 'Turn on' }).click()
  const refusal = await sheet.getByRole('alert').innerText()
  check('a username is refused with an explanation', refusal.includes('not a username'), refusal)

  await field.fill(` ${DISCORD_ID} `)
  await sheet.getByRole('button', { name: 'Turn on' }).click()
  await sheet.waitFor({ state: 'hidden' })
  // Before loading the page: colours fade when the theme changes, which would blur the screenshot.
  await page.emulateMedia({ colorScheme: 'light' })
  await page.setViewportSize({ width: 1280, height: 900 })
  await load()
  await openSheet()
  check(
    'the ID is saved (spaces around it ignored) and still there after a reload',
    (await field.inputValue()) === DISCORD_ID,
    await field.inputValue(),
  )
  await page.screenshot({ path: join(OUT, 'desktop-on-light.png') })

  await sheet.getByRole('button', { name: 'Turn off' }).click()
  await sheet.waitFor({ state: 'hidden' })
  await openSheet()
  check('turning off removes the ID', (await field.inputValue()) === '', await field.inputValue())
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

process.exit(finish('DISCORD E2E', OUT))
