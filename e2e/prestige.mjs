// End-to-end test of prestiging, in a real browser against the running stack.
//
//   BASE_URL=http://localhost:8081 npm run e2e:prestige      (a test stack)
//
// An achievement that resets, the settings with their warning, a player who gets there with real cycles, prestiges and
// starts over, and "times prestiged". It starts an event and ends it, so it refuses to run while one is running
// (ALLOW_ENDING_SESSION=1 overrides on a test stack). It switches off what it made and puts the settings back.

import { chromium } from 'playwright'
import { join } from 'node:path'
import { adminCredentials, BASE, check, finish, logIn, outDir, RUN } from './lib.mjs'

const OUT = outDir('prestige')
const browser = await chromium.launch()
const admin = adminCredentials()
const adminContext = await browser.newContext({ viewport: { width: 1280, height: 900 } })
const adminApi = adminContext.request
const playerContext = await browser.newContext({
  viewport: { width: 390, height: 844 },
  colorScheme: 'dark',
})
const playerApi = playerContext.request
const regular = `Regular ${RUN}`
const reborn = `Reborn ${RUN}`
const games = [`p-game-${RUN}`, `q-game-${RUN}`]
const SETTINGS = `${BASE}/api/admin/settings/achievements`
let startedSession = false
let settingsBefore = null

const stored = async (name) =>
  (await (await adminApi.get(`${BASE}/api/admin/achievements`)).json()).find((rule) => rule.name === name)
const mine = async () => (await playerApi.get(`${BASE}/api/achievements`)).json()
const scrollsSideways = (page) =>
  page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)

async function post(api, path, data) {
  const response = await api.post(`${BASE}/api${path}`, { data })
  if (!response.ok()) throw new Error(`${path}: ${response.status()} ${await response.text()}`)
  return response
}

/** Waits for the check that runs in the background after a cycle. */
async function waitForBalance(expected) {
  let balance
  for (let attempt = 0; attempt < 50; attempt++) {
    balance = (await mine()).balance
    if (balance === expected) break
    await new Promise((resolve) => setTimeout(resolve, 100))
  }
  return balance
}

async function playCycle(activityId) {
  const queue = `/activities/${activityId}/queue`
  // Playing the same game again within seconds is refused by the courtesy cooldown: wait it out.
  for (let attempt = 0; attempt < 30; attempt++) {
    if ((await playerApi.post(`${BASE}/api${queue}/join`)).ok()) break
    await new Promise((resolve) => setTimeout(resolve, 1000))
  }
  await post(playerApi, `${queue}/accept`)
  await post(playerApi, `${queue}/done`)
}

try {
  console.log(`Prestige E2E run ${RUN} against ${BASE}`)
  const page = await adminContext.newPage()
  await logIn(page, admin.username, admin.password)
  const { currencyName } = await (await adminApi.get(`${BASE}/api/branding`)).json()
  const current = await adminApi.get(`${BASE}/api/sessions/current`)
  const running = current.ok() && (await current.text()) !== ''
  if (running && process.env.ALLOW_ENDING_SESSION !== '1') {
    throw new Error('An event is running. End it first, or set ALLOW_ENDING_SESSION=1 on a test stack.')
  }
  if (running) await post(adminApi, '/admin/sessions/end')
  await post(adminApi, '/admin/sessions/start')
  startedSession = true
  settingsBefore = await (await adminApi.get(SETTINGS)).json()
  const activities = []
  for (const name of games) {
    const response = await post(adminApi, '/admin/activities', {
      name,
      capacity: 1,
      minimumCycleSeconds: 0,
      // So the balance is only what the achievements pay.
      coinsPerCycle: 0,
    })
    activities.push(await response.json())
  }
  await post(playerApi, '/authentication/register', {
    username: `p${RUN}`,
    password: 'player-password',
    metaGameOptIn: true,
  })

  // 1. An achievement that resets, and "times prestiged", which can't.
  await page.goto(`${BASE}/admin/achievements`)
  const sheet = page.getByRole('dialog', { name: 'Add an achievement' })
  const resets = sheet.getByRole('switch', { name: 'Resets after prestige' })
  const fillLevel = async (number, threshold, reward) => {
    const level = sheet.getByRole('group', { name: `Level ${number}`, exact: true })
    await level.getByLabel('Reach').fill(String(threshold))
    await level.getByLabel('Reward').fill(String(reward))
  }
  await page.getByRole('button', { name: 'Add an achievement' }).click()
  await sheet.getByLabel('Name').fill(regular)
  await sheet.getByLabel('Where').selectOption({ label: 'All activities together' })
  check(
    'a new achievement is permanent until chosen otherwise',
    (await resets.getAttribute('aria-checked')) === 'false',
    'on',
  )
  await resets.click()
  await fillLevel(1, 1, 100)
  await sheet.getByRole('button', { name: 'Add a level' }).click()
  await fillLevel(2, 2, 200)
  await page.screenshot({ path: join(OUT, 'desktop-form.png') })
  await sheet.getByRole('button', { name: 'Add the achievement' }).click()
  await sheet.waitFor({ state: 'hidden' })
  const line = page
    .getByRole('list', { name: 'Achievements' })
    .getByRole('listitem')
    .filter({ hasText: regular })
  check(
    'the list says it resets after a prestige',
    (await line.innerText()).includes('resets after prestige') && (await stored(regular)).resetsAfterPrestige,
    await line.innerText(),
  )
  await page.getByRole('button', { name: 'Add an achievement' }).click()
  await sheet.getByLabel('Name').fill(reborn)
  await sheet.getByLabel('What counts').selectOption({ label: 'Times prestiged' })
  check(
    '"times prestiged" has no place to choose and never resets',
    (await sheet.getByLabel('Where').count()) === 0 && (await resets.count()) === 0,
    await sheet.innerText(),
  )
  await fillLevel(1, 1, 50)
  await sheet.getByRole('button', { name: 'Add the achievement' }).click()
  await sheet.waitFor({ state: 'hidden' })

  // 2. The settings.
  await page.goto(`${BASE}/admin/settings`)
  const threshold = page.getByLabel('Needed for a prestige')
  await threshold.fill('1000')
  check(
    'the settings warn when a run offers too little',
    await page.getByText('so nobody can reach this').isVisible(),
    await page.locator('main').innerText(),
  )
  await page.getByText('so nobody can reach this').scrollIntoViewIfNeeded()
  await page.screenshot({ path: join(OUT, 'desktop-settings.png') })
  await threshold.fill('2')
  await page.getByLabel('Prestige reward').fill('500')
  await page.getByRole('button', { name: 'Save prestige settings' }).click()
  await page.getByText('Saved.').waitFor()
  const saved = await (await adminApi.get(SETTINGS)).json()
  check(
    'the settings are stored',
    saved.prestigeThreshold === 2 && saved.prestigeReward === 500 && saved.offeredPerRun >= 2,
    JSON.stringify(saved),
  )

  // 3. Halfway there.
  await playCycle(activities[0].id)
  await waitForBalance(100)
  const playerPage = await playerContext.newPage()
  await playerPage.goto(`${BASE}/achievements`)
  const main = playerPage.locator('main')
  const button = playerPage.getByRole('button', { name: 'Prestige', exact: true })
  const row = playerPage
    .getByRole('list', { name: 'Your achievements' })
    .getByRole('listitem')
    .filter({ hasText: regular })
  await row.waitFor()
  check(
    'halfway: the progress shows and the button waits',
    (await main.innerText()).includes('1 of 2 unlocked this run') && (await button.isDisabled()),
    await main.innerText(),
  )
  check(
    'a repeatable achievement says it is about this run',
    (await row.innerText()).includes('Cycles on all activities together · this run'),
    await row.innerText(),
  )
  const early = await playerApi.post(`${BASE}/api/achievements/prestige`)
  check('the server refuses a prestige that is too early', early.status() === 409, early.status())

  // 4. Prestiging.
  await playCycle(activities[1].id)
  await waitForBalance(300)
  await playerPage.reload()
  await row.waitFor()
  check('with enough achievements the button works', await button.isEnabled(), await main.innerText())
  check('the page fits a phone', !(await scrollsSideways(playerPage)), 'scrolls sideways')
  await playerPage.screenshot({ path: join(OUT, 'phone-ready-dark.png') })
  await button.click()
  const confirm = playerPage.getByRole('dialog', { name: 'Prestige now?' })
  await confirm.waitFor()
  await playerPage.screenshot({ path: join(OUT, 'phone-confirm-dark.png') })
  await confirm.getByRole('button', { name: 'Not yet' }).click()
  await confirm.waitFor({ state: 'hidden' })
  check('"Not yet" changes nothing', (await mine()).prestige.timesPrestiged === 0, 'prestiged')
  await button.click()
  await confirm.getByRole('button', { name: `Prestige for 500 ${currencyName}` }).click()
  await confirm.waitFor({ state: 'hidden' })
  // 300 for the run, 500 for the prestige, 50 for "times prestiged".
  check(
    'a prestige pays its reward and "times prestiged"',
    await playerPage.getByText(`You have 850 ${currencyName}.`).isVisible(),
    await main.innerText(),
  )
  check(
    'the run starts over, on the same page',
    (await main.innerText()).includes('0 of 2 unlocked this run') &&
      (await main.innerText()).includes('Prestiged once') &&
      (await row.innerText()).includes('0 of 1 cycles') &&
      !(await row.innerText()).includes('Unlocked:') &&
      (await button.isDisabled()),
    await main.innerText(),
  )
  const again = await playerApi.post(`${BASE}/api/achievements/prestige`)
  check('a second prestige right after is refused', again.status() === 409, again.status())

  // 5. The next run pays again.
  await playCycle(activities[0].id)
  const balance = await waitForBalance(950)
  check('the next run unlocks and pays the same achievement again', balance === 950, balance)
  await playerPage.emulateMedia({ colorScheme: 'light' })
  await playerPage.setViewportSize({ width: 1280, height: 900 })
  await playerPage.reload()
  await row.waitFor()
  await playerPage.screenshot({ path: join(OUT, 'desktop-light.png') })

  // 6. Fixed once somebody has it.
  await page.goto(`${BASE}/admin/achievements`)
  await line.getByRole('button').click()
  const edit = page.getByRole('dialog', { name: `Edit ${regular}` })
  check(
    'whether it resets is fixed once somebody has it',
    await edit.getByRole('switch', { name: 'Resets after prestige' }).isDisabled(),
    'enabled',
  )
} catch (error) {
  check('the E2E script ran to the end', false, error instanceof Error ? error.message : String(error))
  let index = 0
  for (const context of browser.contexts()) {
    for (const page of context.pages()) {
      await page.screenshot({ path: join(OUT, `failure-${++index}.png`), fullPage: true }).catch(() => {})
    }
  }
} finally {
  if (startedSession) await adminApi.post(`${BASE}/api/admin/sessions/end`)
  if (settingsBefore) await adminApi.put(SETTINGS, { data: settingsBefore })
  for (const name of [regular, reborn]) {
    const rule = await stored(name).catch(() => undefined)
    if (rule?.enabled) {
      await adminApi.put(`${BASE}/api/admin/achievements/${rule.id}`, { data: { ...rule, enabled: false } })
    }
  }
  const response = await adminApi.get(`${BASE}/api/admin/activities`)
  const all = response.ok() ? await response.json() : []
  for (const activity of all.filter((one) => games.includes(one.name) && one.enabled)) {
    await adminApi.put(`${BASE}/api/admin/activities/${activity.id}`, {
      data: { ...activity, enabled: false },
    })
  }
  await browser.close()
}

process.exit(finish('PRESTIGE E2E', OUT))
