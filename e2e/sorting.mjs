// End-to-end test of the achievements in their two sections, each sorted on its own, in real browsers against the
// running stack.
//
//   BASE_URL=http://localhost:8081 npm run e2e:sorting      (a test stack)
//
// Two achievements that reset after a prestige and two permanent ones: each is in its own section, and sorting one
// section leaves the other alone, with the popup on a phone and with the menu (and the keyboard) on a computer. It
// switches its achievements off again.

import { chromium } from 'playwright'
import { join } from 'node:path'
import { adminCredentials, BASE, check, finish, outDir, RUN } from './lib.mjs'

const OUT = outDir('sorting')
const browser = await chromium.launch()
const adminContext = await browser.newContext()
const adminApi = adminContext.request
const rules = []

async function ok(response) {
  if (!response.ok()) throw new Error(`${response.url()}: ${response.status()} ${await response.text()}`)
  return response
}
async function addRule(letter, resetsAfterPrestige, reward) {
  const response = await adminApi.post(`${BASE}/api/admin/achievements`, {
    data: {
      name: `${letter}-${RUN}`,
      statistic: 'CYCLES',
      scope: 'ALL_ACTIVITIES',
      resetsAfterPrestige,
      secret: false,
      levels: [{ threshold: 900, reward }],
    },
  })
  rules.push(await (await ok(response)).json())
}

try {
  console.log(`Sorting E2E run ${RUN} against ${BASE}`)
  await ok(await adminApi.post(`${BASE}/api/authentication/login`, { data: adminCredentials() }))
  // By name a comes first, by reward b: nobody has played, so "closest" falls back on the name.
  await addRule('a', true, 10)
  await addRule('b', true, 20)
  await addRule('c', false, 10)
  await addRule('d', false, 20)

  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, colorScheme: 'dark' })
  await ok(
    await context.request.post(`${BASE}/api/authentication/register`, {
      data: { username: `s${RUN}`, password: 'player-password', metaGameOptIn: true },
    }),
  )
  const page = await context.newPage()
  await page.goto(`${BASE}/achievements`)
  /** This run's achievements in a section, as letters. Others on the stack are ignored. */
  const letters = async (section) =>
    (await page.getByRole('list', { name: section, exact: true }).getByRole('listitem').allInnerTexts())
      .map((text) => text.match(new RegExp(`([a-d])-${RUN}`))?.[1] ?? '')
      .join('')
  const both = async () => `${await letters('This run')} ${await letters('Permanent')}`
  const sortButton = (section) =>
    page.getByRole('region', { name: section, exact: true }).getByRole('button', { name: /^Sort by/ })
  await page.getByRole('list', { name: 'Permanent', exact: true }).waitFor()
  check('what resets and what is permanent have their own section', (await both()) === 'ab cd', await both())

  // On a phone, a popup.
  await sortButton('This run').click()
  const popup = page.getByRole('dialog', { name: 'Sort by' })
  await popup.waitFor()
  await page.screenshot({ path: join(OUT, 'phone-dark.png') })
  await popup.getByRole('button', { name: 'Biggest reward' }).click()
  await popup.waitFor({ state: 'hidden' })
  check('sorting one section leaves the other alone', (await both()) === 'ba cd', await both())
  check(
    'the word beside each section says how it is sorted',
    (await sortButton('This run').innerText()) === 'Biggest reward' &&
      (await sortButton('Permanent').innerText()) === 'Closest first',
    `${await sortButton('This run').innerText()} / ${await sortButton('Permanent').innerText()}`,
  )

  // On a computer, a menu, here with the keyboard.
  await page.setViewportSize({ width: 1280, height: 900 })
  await sortButton('Permanent').focus()
  await page.keyboard.press('Enter')
  const menu = page.getByRole('menu', { name: 'Sort by' })
  await menu.waitFor()
  await page.screenshot({ path: join(OUT, 'desktop-dark.png') })
  await page.keyboard.press('Escape')
  await menu.waitFor({ state: 'hidden' })
  check(
    'Escape closes the menu, changes nothing and keeps the focus',
    (await both()) === 'ba cd' &&
      (await sortButton('Permanent').evaluate((one) => one === document.activeElement)),
    await both(),
  )
  await page.keyboard.press('Enter')
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Enter')
  await menu.waitFor({ state: 'hidden' })
  check('the arrow keys and Enter choose another order', (await both()) === 'ba dc', await both())
} catch (error) {
  check('the E2E script ran to the end', false, error instanceof Error ? error.message : String(error))
  let index = 0
  for (const context of browser.contexts()) {
    for (const openPage of context.pages()) {
      await openPage.screenshot({ path: join(OUT, `failure-${++index}.png`), fullPage: true }).catch(() => {})
      console.log(`  failure screenshot ${index}: ${openPage.url()}`)
    }
  }
} finally {
  for (const rule of rules) {
    await adminApi.put(`${BASE}/api/admin/achievements/${rule.id}`, { data: { ...rule, enabled: false } })
  }
  await browser.close()
}

process.exit(finish('SORTING E2E', OUT))
