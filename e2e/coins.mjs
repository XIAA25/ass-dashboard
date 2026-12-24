// End-to-end test of the currency players earn and get, in a real browser against the running stack.
//
//   BASE_URL=http://localhost:8081 npm run e2e:coins      (a test stack: it starts and ends an event)
//
// What a cycle pays (the default and an activity's own amount), the admin giving some, and the header's Admin menu.

import { chromium } from 'playwright'
import { join } from 'node:path'
import {
  adminCredentials,
  BASE,
  check,
  finish,
  logIn,
  openAccount,
  openAdminPage,
  outDir,
  RUN,
} from './lib.mjs'

const OUT = outDir('coins')
const browser = await chromium.launch()
const admin = adminCredentials()
const adminContext = await browser.newContext({ viewport: { width: 1024, height: 900 } })
const adminApi = adminContext.request
const phoneContext = await browser.newContext({ viewport: { width: 390, height: 844 }, colorScheme: 'dark' })
const playerContext = await browser.newContext()
const playerApi = playerContext.request
const player = `c${RUN}`
const popular = `Popular ${RUN}`
const chore = `Chore ${RUN}`

async function ok(response) {
  if (!response.ok()) throw new Error(`${response.url()}: ${response.status()} ${await response.text()}`)
  return response
}
const activities = async () => (await ok(await adminApi.get(`${BASE}/api/admin/activities`))).json()
const stored = async (name) => (await activities()).find((activity) => activity.name === name)
const balance = async () => (await (await ok(await playerApi.get(`${BASE}/api/achievements`))).json()).balance
const settings = async () => (await ok(await adminApi.get(`${BASE}/api/admin/settings/queue`))).json()
async function playOnce(name) {
  const { id } = await stored(name)
  for (const action of ['join', 'accept', 'done']) {
    await ok(await playerApi.post(`${BASE}/api/activities/${id}/queue/${action}`))
  }
}
let startedEvent = false
let originalSettings

try {
  console.log(`Coins E2E run ${RUN} against ${BASE}`)
  const page = await adminContext.newPage()
  await logIn(page, admin.username, admin.password)
  const running = await adminApi.get(`${BASE}/api/sessions/current`)
  if (running.ok() && process.env.ALLOW_ENDING_SESSION !== '1') {
    throw new Error('An event is running. End it first, or set ALLOW_ENDING_SESSION=1 on a test stack.')
  }
  if (running.ok()) await adminApi.post(`${BASE}/api/admin/sessions/end`)
  const { id: playerId } = await (
    await ok(
      await playerApi.post(`${BASE}/api/authentication/register`, {
        data: { username: player, password: 'player-password', metaGameOptIn: true },
      }),
    )
  ).json()
  const { currencyName } = await (await adminApi.get(`${BASE}/api/branding`)).json()
  originalSettings = await settings()

  // 1. The admin pages in the sidebar.
  const menu = page.getByRole('navigation', { name: 'Admin' })
  check(
    'the sidebar lists the admin pages',
    (await menu.getByRole('link').allInnerTexts()).map((text) => text.trim()).join() ===
      'Activities,Achievements,Items,Players,Settings,Branding',
    await menu.innerText(),
  )
  await page.screenshot({ path: join(OUT, 'sidebar-light.png') })

  // 2. The default, on the settings page.
  await openAdminPage(page, 'Settings')
  const reward = page.getByLabel('Reward per cycle')
  await reward.waitFor()
  check(
    'the settings show the default',
    (await reward.inputValue()) === String(originalSettings.coinsPerCycle),
    await reward.inputValue(),
  )
  await reward.fill('120')
  await page.getByRole('button', { name: 'Save' }).click()
  await page.getByText('Saved. It counts from the next turn.').waitFor()
  check('saving stores it', (await settings()).coinsPerCycle === 120, JSON.stringify(await settings()))

  // 3. An activity with the default and one with its own amount.
  await openAdminPage(page, 'Activities')
  for (const [name, amount] of [
    [popular, ''],
    [chore, '500'],
  ]) {
    await page.getByRole('button', { name: 'Add an activity' }).click()
    const form = page.getByRole('dialog', { name: 'Add an activity' })
    await form.getByLabel('Name').fill(name)
    await form.getByLabel('Shortest play that counts').fill('0')
    await form.getByText('Empty: 120, from Settings.').waitFor()
    await form.getByLabel('per cycle').fill(amount)
    if (amount) await page.screenshot({ path: join(OUT, 'activity-form-light.png') })
    await form.getByRole('button', { name: 'Add the activity' }).click()
    await form.waitFor({ state: 'hidden' })
  }
  const list = page.getByRole('list', { name: 'Activities' })
  const line = (name) => list.getByRole('listitem').filter({ hasText: name }).innerText()
  check(
    'the list shows only an amount of its own',
    (await line(chore)).includes(`pays 500 ${currencyName}`) && !(await line(popular)).includes('pays'),
    `${await line(chore)} / ${await line(popular)}`,
  )

  // 4. Playing.
  // Without the courtesy cooldown, so the same activity can be played again at once.
  await ok(
    await adminApi.put(`${BASE}/api/admin/settings/queue`, {
      data: { ...(await settings()), courtesyCooldownSeconds: 0 },
    }),
  )
  await ok(await adminApi.post(`${BASE}/api/admin/sessions/start`))
  startedEvent = true
  const playerPage = await playerContext.newPage()
  await playerPage.goto(`${BASE}/`)
  const card = (name) => playerPage.getByRole('article', { name })
  await card(chore).waitFor()
  /** What an activity's own popup says under its name. */
  const facts = async (name) => {
    await playerPage.getByRole('button', { name, exact: true }).click()
    const popup = playerPage.getByRole('dialog', { name })
    const text = await popup.innerText()
    await popup.getByRole('button', { name: 'Close' }).click()
    await popup.waitFor({ state: 'hidden' })
    return text
  }
  check(
    'an activity says what it pays',
    (await facts(chore)).includes(`500 ${currencyName} per cycle`) &&
      (await facts(popular)).includes(`120 ${currencyName} per cycle`),
    await facts(chore),
  )
  await playerPage.screenshot({ path: join(OUT, 'board-light.png') })
  await playOnce(popular)
  check('a cycle pays the default', (await balance()) === 120, await balance())
  await playOnce(chore)
  check('a cycle pays the activity its own amount', (await balance()) === 620, await balance())

  // 5. Giving, on a phone.
  await ok(await phoneContext.request.post(`${BASE}/api/authentication/login`, { data: admin }))
  const phone = await phoneContext.newPage()
  await phone.goto(`${BASE}/`)
  await openAccount(phone)
  await phone.getByRole('navigation', { name: 'Admin pages' }).getByRole('link', { name: 'Players' }).click()
  await phone.getByLabel('Find a player').fill(player)
  await phone
    .getByRole('list', { name: 'Players', exact: true })
    .getByRole('button', { name: player })
    .click()
  await phone.getByRole('button', { name: `Give ${currencyName}` }).click()
  const give = phone.getByRole('dialog', { name: `Give ${currencyName} to ${player}` })
  await give.getByLabel('Amount').fill('')
  check(
    'without an amount nothing can be given',
    await give.getByRole('button', { name: 'Give', exact: true }).isDisabled(),
  )
  await give.getByLabel('Amount').fill('1500')
  await phone.screenshot({ path: join(OUT, 'phone-give-dark.png') })
  await give.getByRole('button', { name: /^Give 1.?500 / }).click()
  await phone.getByRole('dialog', { name: `${player} got 1,500 ${currencyName}` }).waitFor()
  check('the player gets it at once', (await balance()) === 2120, await balance())

  // 6. Without the meta-game.
  await ok(await playerApi.put(`${BASE}/api/users/me/meta-game`, { data: { metaGameOptIn: false } }))
  await playOnce(chore)
  await playerPage.reload()
  await card(chore).waitFor()
  check('the activity says nothing about it then', !(await facts(chore)).includes('per cycle'))
  const refused = await adminApi.post(`${BASE}/api/admin/users/${playerId}/coins`, { data: { amount: 5 } })
  await phone.reload()
  await phone.getByLabel('Find a player').fill(player)
  await phone
    .getByRole('list', { name: 'Players', exact: true })
    .getByRole('button', { name: player })
    .click()
  await phone.getByRole('button', { name: 'Ban this player' }).waitFor()
  check(
    'a player with the meta-game off cannot be given any',
    refused.status() === 409 &&
      (await phone.getByRole('button', { name: `Give ${currencyName}` }).count()) === 0,
    refused.status(),
  )
  await ok(await playerApi.put(`${BASE}/api/users/me/meta-game`, { data: { metaGameOptIn: true } }))
  check('a cycle played with it off never pays', (await balance()) === 2120, await balance())
} catch (error) {
  check('the E2E script ran to the end', false, error instanceof Error ? error.message : String(error))
  let index = 0
  for (const context of browser.contexts()) {
    for (const page of context.pages()) {
      await page.screenshot({ path: join(OUT, `failure-${++index}.png`), fullPage: true }).catch(() => {})
    }
  }
} finally {
  if (startedEvent) await adminApi.post(`${BASE}/api/admin/sessions/end`)
  if (originalSettings) await adminApi.put(`${BASE}/api/admin/settings/queue`, { data: originalSettings })
  for (const activity of await activities().catch(() => [])) {
    if ([popular, chore].includes(activity.name) && activity.enabled) {
      await adminApi.put(`${BASE}/api/admin/activities/${activity.id}`, {
        data: { ...activity, enabled: false },
      })
    }
  }
  await browser.close()
}

process.exit(finish('COINS E2E', OUT))
