// End-to-end test of unlocking achievements, in a real browser against the running stack.
//
//   BASE_URL=http://localhost:8081 npm run e2e:unlocks      (a test stack)
//
// What the form says before saving, a real cycle that unlocks and pays, the player's own page with its sorting, what is
// fixed once somebody has an achievement, and the page with the meta-game off. It starts an event and ends it, so it
// refuses to run while one is running (ALLOW_ENDING_SESSION=1 overrides on a test stack). It switches off what it made.

import { chromium } from 'playwright'
import { join } from 'node:path'
import { adminCredentials, BASE, check, finish, logIn, outDir, RUN } from './lib.mjs'

const OUT = outDir('unlocks')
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
const together = `Together ${RUN}`
const games = [`a-game-${RUN}`, `b-game-${RUN}`]
let startedSession = false

const stored = async (name) =>
  (await (await adminApi.get(`${BASE}/api/admin/achievements`)).json()).find((rule) => rule.name === name)
const mine = async () => (await playerApi.get(`${BASE}/api/achievements`)).json()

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
  console.log(`Unlocks E2E run ${RUN} against ${BASE}`)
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
    username: `u${RUN}`,
    password: 'player-password',
    metaGameOptIn: true,
  })
  await playCycle(activities[0].id)

  // 1. The form says what saving unlocks, and that is what happens.
  await page.goto(`${BASE}/admin/achievements`)
  await page.getByRole('button', { name: 'Add an achievement' }).click()
  const sheet = page.getByRole('dialog', { name: 'Add an achievement' })
  await sheet.getByLabel('Name').fill(regular)
  await sheet.getByLabel('Where').selectOption({ label: 'One activity' })
  await sheet.getByLabel('Activity', { exact: true }).selectOption({ label: games[0] })
  const fillLevel = async (dialog, number, threshold, reward) => {
    const level = dialog.getByRole('group', { name: `Level ${number}`, exact: true })
    await level.getByLabel('Reach').fill(String(threshold))
    await level.getByLabel('Reward').fill(String(reward))
  }
  await fillLevel(sheet, 1, 1, 100)
  await sheet.getByRole('button', { name: 'Add a level' }).click()
  await fillLevel(sheet, 2, 3, 300)
  const expected = `Saving unlocks 1 achievement at once for 1 player, and pays 100 ${currencyName} in total.`
  await sheet
    .getByText(expected)
    .waitFor({ timeout: 10_000 })
    .catch(() => {})
  check(
    'before saving, the form says what it unlocks, for whom and for how much',
    (await sheet.getByRole('status').innerText()).includes(expected),
    await sheet.getByRole('status').innerText(),
  )
  check('looking at it pays nothing', (await mine()).balance === 0, (await mine()).balance)
  await sheet.getByRole('status').scrollIntoViewIfNeeded()
  await page.screenshot({ path: join(OUT, 'desktop-preview.png') })
  await sheet.getByRole('button', { name: 'Add the achievement' }).click()
  await sheet.waitFor({ state: 'hidden' })
  check('saving pays for the past cycle', (await mine()).balance === 100, (await mine()).balance)

  await post(adminApi, '/admin/achievements', {
    name: together,
    statistic: 'CYCLES',
    scope: 'ALL_ACTIVITIES',
    activityId: null,
    resetsAfterPrestige: false,
    secret: false,
    levels: [
      { threshold: 2, reward: 50 },
      { threshold: 100, reward: 900 },
    ],
  })

  // 2. A new cycle unlocks by itself.
  await playCycle(activities[0].id)
  const balance = await waitForBalance(150)
  check('finishing a cycle unlocks and pays by itself', balance === 150, balance)

  // 3. The notice, then the player's page.
  const playerPage = await playerContext.newPage()
  await playerPage.goto(`${BASE}/`)
  const notice = playerPage.getByRole('region', { name: 'You unlocked 2 achievements' })
  await notice.waitFor()
  await notice.getByRole('button', { name: 'You unlocked 2 achievements' }).click()
  const details = playerPage.getByRole('dialog', { name: 'You unlocked 2 achievements' })
  await details.waitFor()
  const detailsText = await details.innerText()
  check(
    'the notice opens both, with what the player did for them',
    [regular, `1 cycle on ${games[0]}`, together, '2 cycles on all activities together'].every((part) =>
      detailsText.includes(part),
    ),
    detailsText,
  )
  await details.getByRole('button', { name: 'Close' }).click()
  await notice.waitFor({ state: 'detached' })
  await playerPage
    .getByRole('navigation', { name: 'Main' })
    .getByRole('link', { name: 'Achievements' })
    .click()
  const list = playerPage.getByRole('list', { name: 'Permanent' })
  await list.waitFor()
  const rows = list.getByRole('listitem')
  const row = (name) => rows.filter({ hasText: name })
  check(
    'the page shows the balance',
    await playerPage.getByText(`150 ${currencyName}`, { exact: true }).isVisible(),
    await playerPage.locator('main').innerText(),
  )
  const regularText = await row(regular).innerText()
  check(
    'a line shows the progress to the next level and its reward',
    [`2 of 3 cycles on ${games[0]}`, `+300 ${currencyName}`].every((part) => regularText.includes(part)),
    regularText,
  )
  await row(regular).getByRole('button').click()
  const levels = playerPage.getByRole('dialog', { name: regular }).getByRole('listitem')
  const levelTexts = (await levels.allInnerTexts()).map((text) => text.replace(/\s+/g, ' ').trim())
  check(
    'tapping it says what each level asks and pays, and which one they have',
    levelTexts.length === 2 &&
      levelTexts[0].startsWith('1 cycle Unlocked ') &&
      levelTexts[0].endsWith(`+100 ${currencyName}`) &&
      levelTexts[1] === `3 cycles +300 ${currencyName}`,
    levelTexts.join(' | '),
  )
  await playerPage.screenshot({ path: join(OUT, 'phone-levels-dark.png') })
  await playerPage.keyboard.press('Escape')
  check(
    'a player has no way to the admin pages',
    (await playerPage.locator('a[href^="/admin"]').count()) === 0,
    'shown',
  )
  const section = playerPage.getByRole('region', { name: 'Permanent' })
  const sortBy = async (now, next) => {
    await section.getByRole('button', { name: `Sort by: ${now}` }).click()
    await playerPage.getByRole('dialog', { name: 'Sort by' }).getByRole('button', { name: next }).click()
  }
  const position = async (name) => (await rows.allInnerTexts()).findIndex((text) => text.includes(name))
  check(
    'the closest to unlocking comes first',
    (await position(regular)) < (await position(together)),
    await rows.allInnerTexts(),
  )
  await sortBy('Closest first', 'Biggest reward')
  check(
    'sorting by reward puts the biggest first',
    (await position(together)) < (await position(regular)),
    await rows.allInnerTexts(),
  )
  await sortBy('Biggest reward', 'Recently unlocked')
  check(
    'sorting by date puts the latest unlock first',
    (await position(together)) < (await position(regular)),
    await rows.allInnerTexts(),
  )
  check(
    'the page fits a phone',
    !(await playerPage.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    )),
    'scrolls sideways',
  )
  await playerPage.screenshot({ path: join(OUT, 'phone-dark.png') })

  // 4. Fixed once somebody has it.
  await page.getByRole('list', { name: 'Achievements' }).getByRole('button', { name: regular }).click()
  const edit = page.getByRole('dialog', { name: regular })
  await edit.waitFor()
  const reach = (number) =>
    edit.getByRole('group', { name: `Level ${number}`, exact: true }).getByLabel('Reach')
  check(
    'what it counts and the unlocked level are fixed; the other level is not',
    (await edit.getByLabel('What counts').isDisabled()) &&
      (await edit.getByLabel('Where').isDisabled()) &&
      (await reach(1).isDisabled()) &&
      (await edit.getByRole('button', { name: 'Remove level 1' }).isDisabled()) &&
      (await reach(2).isEnabled()),
    await edit.innerText(),
  )
  await page.screenshot({ path: join(OUT, 'desktop-fixed.png') })
  await fillLevel(edit, 2, 2, 300)
  await edit.getByRole('button', { name: 'Save' }).click()
  await edit.waitFor({ state: 'hidden' })
  check('lowering a free level unlocks it at once', (await mine()).balance === 450, (await mine()).balance)

  // 5. On a desktop, then with the meta-game off.
  await playerPage.emulateMedia({ colorScheme: 'light' })
  await playerPage.setViewportSize({ width: 1280, height: 900 })
  await playerPage.reload()
  await list.waitFor()
  check(
    'with every level unlocked, it says so',
    (await row(regular).innerText()).includes('All unlocked'),
    await row(regular).innerText(),
  )
  await playerPage.screenshot({ path: join(OUT, 'desktop-light.png') })
  await playerApi.put(`${BASE}/api/users/me/meta-game`, { data: { metaGameOptIn: false } })
  await playerPage.reload()
  await playerPage.getByText('The meta-game is off').waitFor()
  check(
    'with the meta-game off there is no list and no link',
    (await list.count()) === 0 &&
      (await playerPage
        .getByRole('navigation', { name: 'Main' })
        .getByRole('link', { name: 'Achievements' })
        .count()) === 0,
    await playerPage.locator('body').innerText(),
  )
  await playerPage.screenshot({ path: join(OUT, 'desktop-off-light.png') })
  await playerPage.getByRole('button', { name: 'Turn on the meta-game' }).click()
  await playerPage
    .getByRole('dialog', { name: 'Meta-game' })
    .getByRole('switch', { name: 'I take part' })
    .click()
  await playerPage.keyboard.press('Escape')
  await list.waitFor()
  check(
    'turning it on from there brings everything back',
    await playerPage.getByText(`450 ${currencyName}`, { exact: true }).isVisible(),
    await playerPage.locator('main').innerText(),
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
  for (const name of [regular, together]) {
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

process.exit(finish('UNLOCKS E2E', OUT))
