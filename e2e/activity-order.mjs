// End-to-end test of a player's own order of the activities, in real browsers against the running stack.
//
//   BASE_URL=http://localhost:8081 npm run e2e:activity-order      (a test stack)
//
// Sorted by name at first; arranging in the sheet and saving; the same order on another device; nobody else's board
// changes; closing without saving changes nothing; a new activity goes last; back to alphabetical. Needs no event
// and ends none. It switches its activities off at the end.

import { chromium } from 'playwright'
import { join } from 'node:path'
import { adminCredentials, BASE, check, finish, outDir, RUN } from './lib.mjs'

const OUT = outDir('activity-order')
const TIMEOUT = 10_000 // the board is polled every 2 s

const browser = await chromium.launch()
const adminContext = await browser.newContext()
const adminApi = adminContext.request
const activities = []

async function createActivity(letter) {
  const response = await adminApi.post(`${BASE}/api/admin/activities`, {
    data: { name: `order-${RUN}-${letter}`, capacity: 1, minimumCycleSeconds: 0 },
  })
  activities.push(await response.json())
}

const phone = { viewport: { width: 390, height: 844 }, colorScheme: 'dark' }

async function openBoard(context) {
  const page = await context.newPage()
  await page.goto(`${BASE}/`)
  await page.getByRole('region', { name: 'Your status' }).waitFor()
  return page
}

async function register(suffix, options) {
  const context = await browser.newContext(options)
  const credentials = { username: `o${RUN}${suffix}`, password: 'player-password' }
  await context.request.post(`${BASE}/api/authentication/register`, {
    data: { ...credentials, metaGameOptIn: false },
  })
  return { credentials, page: await openBoard(context) }
}

/** This run's activities as the page's cards show them, as letters: "abc". Others on the stack are ignored. */
async function cards(page) {
  const names = await page.getByRole('article').evaluateAll((all) => all.map((one) => one.ariaLabel))
  return names
    .filter((name) => name.startsWith(`order-${RUN}-`))
    .map((name) => name.at(-1))
    .join('')
}

async function waitForCards(page, expected) {
  const deadline = Date.now() + TIMEOUT
  while ((await cards(page)) !== expected && Date.now() < deadline) await page.waitForTimeout(100)
  return (await cards(page)) === expected
}

try {
  console.log(`Activity order E2E run ${RUN} against ${BASE}`)
  await adminApi.post(`${BASE}/api/authentication/login`, { data: adminCredentials() })
  for (const letter of ['b', 'a', 'c']) await createActivity(letter)

  const ann = await register('ann', phone)
  const bob = await register('bob', { viewport: { width: 1280, height: 900 } })
  const { page } = ann
  const sheet = page.getByRole('dialog', { name: 'Your order' })
  const openSheet = async () => {
    await page.getByRole('button', { name: 'Change the order' }).click()
    await sheet.waitFor()
  }
  const move = (letter, direction) =>
    sheet.getByRole('button', { name: `Move order-${RUN}-${letter} ${direction}` }).click()

  check('without a choice, the board is sorted by name', await waitForCards(page, 'abc'), await cards(page))

  await openSheet()
  const rows = sheet.getByRole('listitem')
  check(
    'the first activity cannot go up, the last cannot go down',
    (await rows.first().getByRole('button', { name: /up$/ }).isDisabled()) &&
      (await rows.last().getByRole('button', { name: /down$/ }).isDisabled()),
    'enabled',
  )
  await move('c', 'up')
  await page.screenshot({ path: join(OUT, 'phone-sheet-dark.png') })
  await page.keyboard.press('Escape')
  await sheet.waitFor({ state: 'hidden' })
  await page.waitForTimeout(2500) // one more board read
  check('closing without saving changes nothing', (await cards(page)) === 'abc', await cards(page))

  await openSheet()
  await move('c', 'up')
  await move('c', 'up')
  await sheet.getByRole('button', { name: 'Save my order' }).click()
  await sheet.waitFor({ state: 'hidden' })
  check('saving shows the new order at once', (await cards(page)) === 'cab', await cards(page))
  await page.screenshot({ path: join(OUT, 'phone-board-dark.png') })

  const secondDevice = await browser.newContext({ viewport: { width: 1280, height: 900 } })
  await secondDevice.request.post(`${BASE}/api/authentication/login`, { data: ann.credentials })
  const secondPage = await openBoard(secondDevice)
  check(
    'the order follows the player to another device',
    await waitForCards(secondPage, 'cab'),
    await cards(secondPage),
  )
  await secondPage.screenshot({ path: join(OUT, 'desktop-board.png') })
  await secondPage.getByRole('button', { name: 'Change the order' }).click()
  await secondPage.getByRole('dialog', { name: 'Your order' }).waitFor()
  await secondPage.screenshot({ path: join(OUT, 'desktop-sheet.png') })
  check("another player's board does not change", (await cards(bob.page)) === 'abc', await cards(bob.page))

  await createActivity('0')
  check('a new activity goes last, whatever its name', await waitForCards(page, 'cab0'), await cards(page))

  await openSheet()
  await sheet.getByRole('button', { name: 'Back to alphabetical' }).click()
  await sheet.waitFor({ state: 'hidden' })
  check('"Back to alphabetical" sorts by name again', (await cards(page)) === '0abc', await cards(page))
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
  for (const activity of activities) {
    await adminApi.put(`${BASE}/api/admin/activities/${activity.id}`, {
      data: { ...activity, enabled: false },
    })
  }
  await browser.close()
}

process.exit(finish('ACTIVITY ORDER E2E', OUT))
