// End-to-end test of a player switching the meta-game on and off, in a real browser against the running stack.
//
//   BASE_URL=http://localhost:8081 npm run e2e:meta-game      (a test stack)

import { chromium } from 'playwright'
import { join } from 'node:path'
import { accountLine, BASE, check, finish, openAccount, outDir, RUN } from './lib.mjs'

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
    await openAccount(page)
    await accountLine(page, 'Meta-game').click()
    await sheet.waitFor()
  }
  const onOff = sheet.getByRole('switch', { name: 'I take part' })
  const isOn = async () => (await onOff.getAttribute('aria-checked')) === 'true'
  /** Saved at once: the switch only turns once the server has it. */
  const flip = async (to) => {
    await onOff.click()
    await sheet.locator(`[role="switch"][aria-checked="${to}"]`).waitFor()
  }
  const links = async () => (await page.locator('nav:visible a').allInnerTexts()).map((text) => text.trim())
  const load = async () => {
    await page.goto(`${BASE}/`)
    await page.getByRole('region', { name: 'Your status' }).waitFor()
  }

  await load()
  await openSheet()
  const names = await links()
  check(
    'chosen at registration: it is on, and can be turned off',
    (await isOn()) && (await sheet.innerText()).includes('Switch it off'),
    await sheet.innerText(),
  )
  check(
    'the gacha and the achievements are in the navigation',
    ['Gacha', 'Achievements'].every((name) => names.includes(name)),
    names.join(),
  )
  await page.screenshot({ path: join(OUT, 'phone-on-dark.png') })

  await flip(false)
  check('turning it off is saved', (await optedIn()) === false, await optedIn())
  check(
    'without a reload the popup says it is off',
    !(await isOn()) && (await sheet.innerText()).includes('Switch it on'),
    await sheet.innerText(),
  )
  const without = await links()
  check(
    'the gacha and the achievements are gone from the navigation',
    !without.includes('Gacha') && !without.includes('Achievements') && without.includes('Board'),
    without.join(),
  )
  for (const path of ['gacha', 'achievements']) {
    await page.goto(`${BASE}/${path}`)
    await page.getByRole('button', { name: 'Turn on the meta-game' }).waitFor()
    check(
      `the address /${path} says it is off, and offers to turn it on`,
      (await page.getByRole('main').innerText()).includes('The meta-game is off'),
      await page.getByRole('main').innerText(),
    )
  }
  await page.getByRole('button', { name: 'Turn on the meta-game' }).click()
  await sheet.waitFor()
  check('that button opens the same popup', !(await isOn()), await sheet.innerText())

  // Before loading the page: colours fade when the theme changes, which would blur the screenshot.
  await page.emulateMedia({ colorScheme: 'light' })
  await page.setViewportSize({ width: 1280, height: 900 })
  await load()
  await openSheet()
  check('it is still off after a reload', !(await isOn()), await sheet.innerText())
  await page.screenshot({ path: join(OUT, 'desktop-off-light.png') })

  await flip(true)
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
