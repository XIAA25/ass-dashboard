// End-to-end test of banning, in real browsers against the running stack.
//
//   BASE_URL=http://localhost:8081 npm run e2e:ban      (a test stack)
//
// The admin bans a player in the middle of a play: their seat is offered to the next player, their own screen goes to
// the login page and stays there, logging in says why, and they are gone from the player picker. Then the unban. It
// refuses to run while an event is running (ALLOW_ENDING_SESSION=1 overrides on a test stack), ends the event it
// started, and switches its activity off.

import { chromium } from 'playwright'
import { join } from 'node:path'
import { adminCredentials, BASE, check, finish, logIn, outDir, openAdminPage, RUN } from './lib.mjs'

const OUT = outDir('ban')
const TIMEOUT = 10_000 // the board is polled every 2 s
const PASSWORD = 'player-password'

const browser = await chromium.launch()
const admin = adminCredentials()
const desktop = await browser.newContext({ viewport: { width: 1280, height: 900 } })
const api = desktop.request
let activity = null
let startedEvent = false

async function register(suffix) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, colorScheme: 'dark' })
  const username = `b${RUN}${suffix}`
  const response = await context.request.post(`${BASE}/api/authentication/register`, {
    data: { username, password: PASSWORD, metaGameOptIn: false },
  })
  return { context, username, id: (await response.json()).id }
}

const act = (player, action) =>
  player.context.request.post(`${BASE}/api/activities/${activity.id}/queue/${action}`)

async function queue() {
  const board = await (await api.get(`${BASE}/api/board`)).json()
  const { playing, offered, waiting } = board.activities.find((one) => one.id === activity.id)
  return [playing, offered, waiting]
    .map((players) => players.map((player) => player.username).join())
    .join('|')
}

try {
  console.log(`Ban E2E run ${RUN} against ${BASE}`)
  const page = await desktop.newPage()
  await logIn(page, admin.username, admin.password)
  const running = await api.get(`${BASE}/api/sessions/current`)
  if (running.ok() && process.env.ALLOW_ENDING_SESSION !== '1') {
    throw new Error('An event is running. End it first, or set ALLOW_ENDING_SESSION=1 on a test stack.')
  }
  if (running.ok()) await api.post(`${BASE}/api/admin/sessions/end`)
  const created = await api.post(`${BASE}/api/admin/activities`, {
    data: { name: `ban-${RUN}`, capacity: 1, minimumCycleSeconds: 0 },
  })
  activity = await created.json()
  const ann = await register('ann')
  const bob = await register('bob')
  await api.post(`${BASE}/api/admin/sessions/start`)
  startedEvent = true
  await act(ann, 'join')
  await act(ann, 'accept')
  await act(bob, 'join')
  const annPage = await ann.context.newPage()
  await annPage.goto(`${BASE}/`)
  await annPage.getByRole('region', { name: 'Your status' }).waitFor()

  const players = page.getByRole('list', { name: 'Players', exact: true })
  const banned = page.getByRole('list', { name: 'Banned' })
  const sheet = page.getByRole('dialog', { name: ann.username, exact: true })
  const question = page.getByRole('dialog', { name: `Ban ${ann.username}?` })

  // 1. Banning.
  await openAdminPage(page, 'Players')
  await page.getByLabel('Find a player').fill(ann.username)
  await players.getByRole('button', { name: new RegExp(ann.username) }).click()
  await sheet.getByRole('button', { name: 'Ban this player' }).click()
  await question.waitFor()
  await page.screenshot({ path: join(OUT, 'desktop-question.png') })
  await question.getByRole('button', { name: 'Cancel' }).click()
  check(
    'banning asks first, and Cancel changes nothing',
    (await queue()) === `${ann.username}||${bob.username}`,
    await queue(),
  )
  await sheet.getByRole('button', { name: 'Ban this player' }).click()
  await question.getByRole('button', { name: `Ban ${ann.username}` }).click()
  await question.waitFor({ state: 'hidden' })
  await banned.getByRole('button', { name: new RegExp(ann.username) }).waitFor()
  check(
    'the player moves to the Banned list',
    (await players.getByRole('button', { name: new RegExp(ann.username) }).count()) === 0,
    'still among the players',
  )
  await page.screenshot({ path: join(OUT, 'desktop-banned.png') })
  check('their seat is offered to the next player', (await queue()) === `|${bob.username}|`, await queue())

  // 2. The banned player.
  await annPage.waitForURL(`${BASE}/login`, { timeout: TIMEOUT })
  await annPage.waitForTimeout(2500) // longer than one read of the board: it must not bounce back
  check(
    'their open screen goes to the login page and stays there',
    annPage.url() === `${BASE}/login` && (await annPage.getByRole('button', { name: 'Log in' }).isVisible()),
    annPage.url(),
  )
  await annPage.getByLabel('Username').fill(ann.username)
  await annPage.getByLabel('Password').fill(PASSWORD)
  await annPage.getByRole('button', { name: 'Log in' }).click()
  const reason = await annPage.getByRole('alert').innerText()
  check('logging in says why it is refused', reason === 'This account is banned', reason)
  await annPage.screenshot({ path: join(OUT, 'phone-login-dark.png') })

  // 3. The player picker.
  await page.getByRole('link', { name: 'Board', exact: true }).click()
  await page.getByRole('button', { name: activity.name, exact: true }).click()
  await page.getByRole('button', { name: 'Add a player' }).click()
  const picker = page.getByRole('dialog', { name: 'Add a player' })
  await picker.getByLabel('Find a player').fill(`b${RUN}`)
  await picker.getByRole('button', { name: new RegExp(bob.username) }).waitFor()
  check(
    'the player picker does not list them',
    (await picker.getByRole('button', { name: new RegExp(ann.username) }).count()) === 0,
    'listed',
  )
  await page.keyboard.press('Escape')
  await page.keyboard.press('Escape')

  // 4. An admin.
  await openAdminPage(page, 'Players')
  await page.getByLabel('Find a player').fill(admin.username)
  await players
    .getByRole('listitem')
    .filter({ hasText: /Admin$/ })
    .first()
    .getByRole('button')
    .click()
  const adminSheet = page.getByRole('dialog', { name: admin.username })
  await adminSheet.waitFor()
  const own = await (await api.get(`${BASE}/api/users/me`)).json()
  const refusal = await api.post(`${BASE}/api/admin/users/${own.id}/ban`)
  check(
    'an admin cannot be banned, on screen or by the backend',
    (await adminSheet.getByRole('button', { name: /Ban/ }).count()) === 0 && refusal.status() === 409,
    refusal.status(),
  )
  await page.keyboard.press('Escape')

  // 5. The unban.
  await page.getByLabel('Find a player').fill(ann.username)
  await banned.getByRole('button', { name: new RegExp(ann.username) }).click()
  await page.screenshot({ path: join(OUT, 'desktop-unban.png') })
  await sheet.getByRole('button', { name: 'Unban' }).click()
  await players.getByRole('button', { name: new RegExp(ann.username) }).waitFor()
  check('after the unban the Banned list is gone', (await banned.count()) === 0, 'still there')
  await annPage.getByRole('button', { name: 'Log in' }).click()
  await annPage.getByRole('region', { name: 'Your status' }).waitFor()
  check('they can log in again, but are in no queue', (await queue()) === `|${bob.username}|`, await queue())
} catch (error) {
  check('the E2E script ran to the end', false, error instanceof Error ? error.message : String(error))
  let index = 0
  for (const context of browser.contexts()) {
    for (const openPage of context.pages()) {
      await openPage.screenshot({ path: join(OUT, `failure-${++index}.png`), fullPage: true }).catch(() => {})
    }
  }
} finally {
  if (startedEvent) await api.post(`${BASE}/api/admin/sessions/end`)
  if (activity) {
    await api.put(`${BASE}/api/admin/activities/${activity.id}`, { data: { ...activity, enabled: false } })
  }
  await browser.close()
}

process.exit(finish('BAN E2E', OUT))
