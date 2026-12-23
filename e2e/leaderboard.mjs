// End-to-end test of the leaderboard and secret achievements, in a real browser against the running stack.
//
//   BASE_URL=http://localhost:8081 npm run e2e:leaderboard      (a test stack)
//
// Two players on the leaderboard, what one sees of the other, and a secret achievement: its name must not be anywhere in
// what the server sends to a player who doesn't have it. It starts an event and ends it, so it refuses to run while one is
// running (ALLOW_ENDING_SESSION=1 overrides on a test stack). It switches off what it made.

import { chromium } from 'playwright'
import { join } from 'node:path'
import { adminCredentials, BASE, check, finish, logIn, outDir, RUN } from './lib.mjs'

const OUT = outDir('leaderboard')
const browser = await chromium.launch()
const admin = adminCredentials()
const adminContext = await browser.newContext({ viewport: { width: 1280, height: 900 } })
const adminApi = adminContext.request
const game = `l-game-${RUN}`
const open = `Open ${RUN}`
const hush = `Hush ${RUN}`
const veteran = { name: `v${RUN}` }
const newcomer = { name: `n${RUN}` }
let startedSession = false

const stored = async (name) =>
  (await (await adminApi.get(`${BASE}/api/admin/achievements`)).json()).find((rule) => rule.name === name)
const scrollsSideways = (page) =>
  page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)

async function post(api, path, data) {
  const response = await api.post(`${BASE}/api${path}`, { data })
  if (!response.ok()) throw new Error(`${path}: ${response.status()} ${await response.text()}`)
  return response
}

async function register(player, options) {
  player.context = await browser.newContext(options)
  player.api = player.context.request
  const response = await post(player.api, '/authentication/register', {
    username: player.name,
    password: 'player-password',
    metaGameOptIn: true,
  })
  player.id = (await response.json()).id
}

try {
  console.log(`Leaderboard E2E run ${RUN} against ${BASE}`)
  const page = await adminContext.newPage()
  await logIn(page, admin.username, admin.password)
  const current = await adminApi.get(`${BASE}/api/sessions/current`)
  const running = current.ok() && (await current.text()) !== ''
  if (running && process.env.ALLOW_ENDING_SESSION !== '1') {
    throw new Error('An event is running. End it first, or set ALLOW_ENDING_SESSION=1 on a test stack.')
  }
  if (running) await post(adminApi, '/admin/sessions/end')
  await post(adminApi, '/admin/sessions/start')
  startedSession = true
  const activity = await (
    await post(adminApi, '/admin/activities', { name: game, capacity: 2, minimumCycleSeconds: 0 })
  ).json()
  await register(veteran, { viewport: { width: 1280, height: 900 } })
  await register(newcomer, { viewport: { width: 390, height: 844 }, colorScheme: 'dark' })
  const queue = `/activities/${activity.id}/queue`
  await post(veteran.api, `${queue}/join`)
  await post(veteran.api, `${queue}/accept`)
  await post(veteran.api, `${queue}/done`)
  // Unlocked when they are added, for the cycle above: nothing to wait for.
  await post(adminApi, '/admin/achievements', {
    name: open,
    statistic: 'CYCLES',
    scope: 'ONE_ACTIVITY',
    activityId: activity.id,
    resetsAfterPrestige: false,
    secret: false,
    levels: [
      { threshold: 1, reward: 100 },
      { threshold: 5, reward: 500 },
    ],
  })

  // 1. A secret one, written in the form.
  await page.goto(`${BASE}/admin/achievements`)
  await page.getByRole('button', { name: 'Add an achievement' }).click()
  const sheet = page.getByRole('dialog', { name: 'Add an achievement' })
  const secret = sheet.getByRole('switch', { name: 'Secret' })
  const resets = sheet.getByRole('switch', { name: 'Resets after prestige' })
  await resets.click()
  check('an achievement that resets cannot be secret', (await secret.count()) === 0, 'offered')
  await resets.click()
  await sheet.getByLabel('Name').fill(hush)
  await sheet.getByLabel('Where').selectOption({ label: 'One activity' })
  await sheet.getByLabel('Activity', { exact: true }).selectOption({ label: game })
  await secret.click()
  const level = sheet.getByRole('group', { name: 'Level 1', exact: true })
  await level.getByLabel('Reach').fill('1')
  await level.getByLabel('Reward').fill('777')
  await secret.scrollIntoViewIfNeeded()
  await page.screenshot({ path: join(OUT, 'desktop-form.png') })
  await sheet.getByRole('button', { name: 'Add the achievement' }).click()
  await sheet.waitFor({ state: 'hidden' })
  const line = page
    .getByRole('list', { name: 'Achievements' })
    .getByRole('listitem')
    .filter({ hasText: hush })
  check(
    'the admin sees that it is secret',
    (await line.innerText()).includes('· secret'),
    await line.innerText(),
  )

  // 2. The newcomer, without any achievement.
  const phone = await newcomer.context.newPage()
  await phone.goto(`${BASE}/achievements`)
  const tabs = phone.getByRole('navigation', { name: 'Achievements' })
  await phone.getByRole('list', { name: 'Your achievements' }).getByText(open).waitFor()
  const own = await (await newcomer.api.get(`${BASE}/api/achievements`)).text()
  check('the server never names a secret to who lacks it, on their own page', !own.includes(hush), own)
  check(
    'their own page only says that secrets are left',
    /secret achievements? left to find/.test(await phone.locator('main').innerText()),
    await phone.locator('main').innerText(),
  )
  await tabs.getByRole('link', { name: 'Leaderboard' }).click()
  const board = phone.getByRole('list', { name: 'Leaderboard' })
  await board.waitFor()
  const row = board.getByRole('listitem').filter({ hasText: veteran.name })
  check(
    'the leaderboard counts permanent achievements, the secret one included',
    (await row.innerText()).includes('2 permanent · 0 prestiges'),
    await row.innerText(),
  )
  check(
    'who has nothing yet is not on it',
    (await board.getByText(newcomer.name).count()) === 0,
    'on the leaderboard',
  )
  check('the leaderboard fits a phone', !(await scrollsSideways(phone)), 'scrolls sideways')
  await phone.screenshot({ path: join(OUT, 'phone-leaderboard-dark.png') })
  await row.getByRole('button').click()
  const profile = phone.getByRole('dialog', { name: veteran.name })
  const unlocked = profile.getByRole('list', { name: 'Unlocked achievements' })
  await unlocked.waitFor()
  const seen = await unlocked.innerText()
  check(
    'a row opens what that player has: only the levels they unlocked',
    seen.includes(open) && seen.includes(`Cycles on ${game}`) && /Unlocked: 1$/m.test(seen),
    seen,
  )
  check(
    'a secret they lack only says "Secret achievement"',
    (await unlocked.getByText('Secret achievement').count()) === 1 && !seen.includes(hush),
    seen,
  )
  const sent = await (await newcomer.api.get(`${BASE}/api/achievements/players/${veteran.id}`)).text()
  check(
    'the server sends nothing about it but the count',
    !sent.includes(hush) && !sent.includes('777') && JSON.parse(sent).hiddenSecrets === 1,
    sent,
  )
  await phone.screenshot({ path: join(OUT, 'phone-player-dark.png') })
  await phone.keyboard.press('Escape')
  await phone.goBack()
  await phone.getByRole('list', { name: 'Your achievements' }).waitFor()
  check('"back" returns to one\'s own achievements', !phone.url().includes('leaderboard'), phone.url())

  // 3. The veteran, who has it.
  const desktop = await veteran.context.newPage()
  await desktop.goto(`${BASE}/achievements`)
  const mine = desktop
    .getByRole('list', { name: 'Your achievements' })
    .getByRole('listitem')
    .filter({ hasText: hush })
  await mine.waitFor()
  const mineText = await mine.innerText()
  check(
    'who has a secret sees all of it',
    ['Secret', `Cycles on ${game}`, 'Unlocked: 1'].every((part) => mineText.includes(part)),
    mineText,
  )
  await desktop.goto(`${BASE}/achievements?tab=leaderboard`)
  const me = desktop
    .getByRole('list', { name: 'Leaderboard' })
    .getByRole('listitem')
    .filter({ hasText: veteran.name })
  await me.waitFor()
  check("one's own row says so", (await me.innerText()).includes('(you)'), await me.innerText())
  await desktop.screenshot({ path: join(OUT, 'desktop-leaderboard-light.png') })
  await me.getByRole('button').click()
  const self = desktop.getByRole('dialog', { name: veteran.name })
  await self.getByText(hush).waitFor()
  await desktop.screenshot({ path: join(OUT, 'desktop-player-light.png') })

  // 4. Off the leaderboard.
  await veteran.api.put(`${BASE}/api/users/me/meta-game`, { data: { metaGameOptIn: false } })
  const listed = await (await newcomer.api.get(`${BASE}/api/achievements/leaderboard`)).json()
  const closed = await newcomer.api.get(`${BASE}/api/achievements/players/${veteran.id}`)
  check(
    'with the meta-game off, a player is not on it and cannot be opened',
    !listed.some((entry) => entry.userId === veteran.id) && closed.status() === 404,
    closed.status(),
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
  for (const name of [open, hush]) {
    const rule = await stored(name).catch(() => undefined)
    if (rule?.enabled) {
      await adminApi.put(`${BASE}/api/admin/achievements/${rule.id}`, { data: { ...rule, enabled: false } })
    }
  }
  const response = await adminApi.get(`${BASE}/api/admin/activities`)
  const all = response.ok() ? await response.json() : []
  for (const activity of all.filter((one) => one.name === game && one.enabled)) {
    await adminApi.put(`${BASE}/api/admin/activities/${activity.id}`, {
      data: { ...activity, enabled: false },
    })
  }
  await browser.close()
}

process.exit(finish('LEADERBOARD E2E', OUT))
