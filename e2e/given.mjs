// End-to-end test of achievements the admin gives by hand, in a real browser against the running stack.
//
//   BASE_URL=http://localhost:8081 npm run e2e:given      (a test stack)
//
// Adding one in the form, giving it to a player after a confirmation, and what that player and the list show. It needs no
// event. It switches off what it made; the player keeps the achievement.

import { chromium } from 'playwright'
import { join } from 'node:path'
import { adminCredentials, BASE, check, finish, logIn, outDir, RUN } from './lib.mjs'

const OUT = outDir('given')
const browser = await chromium.launch()
const admin = adminCredentials()
const adminContext = await browser.newContext({ viewport: { width: 390, height: 844 }, colorScheme: 'dark' })
const adminApi = adminContext.request
const playerContext = await browser.newContext({ viewport: { width: 1280, height: 900 } })
const playerApi = playerContext.request
const champion = `Champion ${RUN}`
const player = `g${RUN}`

const stored = async () =>
  (await (await adminApi.get(`${BASE}/api/admin/achievements`)).json()).find((rule) => rule.name === champion)
const mine = async () => (await playerApi.get(`${BASE}/api/achievements`)).json()
const scrollsSideways = (page) =>
  page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)

try {
  console.log(`Given achievements E2E run ${RUN} against ${BASE}`)
  const registered = await playerApi.post(`${BASE}/api/authentication/register`, {
    data: { username: player, password: 'player-password', metaGameOptIn: true },
  })
  if (!registered.ok()) throw new Error(`register: ${registered.status()}`)
  const page = await adminContext.newPage()
  await logIn(page, admin.username, admin.password)
  const { currencyName } = await (await adminApi.get(`${BASE}/api/branding`)).json()

  // 1. The form: only a reward.
  await page.goto(`${BASE}/admin/achievements`)
  await page.getByRole('button', { name: 'Add an achievement' }).click()
  const form = page.getByRole('dialog', { name: 'Add an achievement' })
  await form.getByLabel('Name').fill(champion)
  await form.getByLabel('What counts').selectOption({ label: 'Given by the admin' })
  check(
    'it has a reward, but no levels, places or reset',
    (await form.getByLabel('Reward').count()) === 1 &&
      (await form.getByLabel('Reach').count()) === 0 &&
      (await form.getByLabel('Where').count()) === 0 &&
      (await form.getByRole('switch', { name: 'Resets after prestige' }).count()) === 0,
    await form.innerText(),
  )
  await form.getByLabel('Reward').fill('500')
  await form.getByText('Nobody unlocks this by themselves').waitFor()
  await page.screenshot({ path: join(OUT, 'phone-form-dark.png') })
  await form.getByRole('button', { name: 'Add the achievement' }).click()
  await form.waitFor({ state: 'hidden' })
  check('the list with its "Give" button fits a phone', !(await scrollsSideways(page)), 'scrolls sideways')

  // 2. The player sees it, without any progress.
  const desktop = await playerContext.newPage()
  await desktop.goto(`${BASE}/achievements`)
  const line = desktop
    .getByRole('list', { name: 'Your achievements' })
    .getByRole('listitem')
    .filter({ hasText: champion })
  await line.waitFor()
  const before = await line.innerText()
  check(
    'before it is given, the player sees the reward and no progress',
    before.includes('Given by the admin') &&
      before.includes(`+500 ${currencyName}`) &&
      !/ of |Unlocked/.test(before),
    before,
  )

  // 3. Giving asks first.
  const give = page.getByRole('button', { name: `Give ${champion}` })
  await give.click()
  const picker = page.getByRole('dialog', { name: `Give ${champion}`, exact: true })
  await picker.getByLabel('Find a player').fill(player)
  await page.screenshot({ path: join(OUT, 'phone-picker-dark.png') })
  await picker.getByRole('button', { name: player }).click()
  const confirm = page.getByRole('dialog', { name: `Give ${champion} to ${player}?` })
  await confirm.waitFor()
  check(
    'it asks first, with what it pays',
    (await confirm.innerText()).includes(`500 ${currencyName}`),
    await confirm.innerText(),
  )
  await page.screenshot({ path: join(OUT, 'phone-confirm-dark.png') })
  await confirm.getByRole('button', { name: 'Choose someone else' }).click()
  await picker.waitFor()
  check('going back gives nothing', (await mine()).balance === 0, (await mine()).balance)
  await picker.getByLabel('Find a player').fill(player)
  await picker.getByRole('button', { name: player }).click()
  await confirm.getByRole('button', { name: 'Give it' }).click()
  await confirm.waitFor({ state: 'hidden' })
  check('confirming pays the player', (await mine()).balance === 500, (await mine()).balance)

  // 4. Afterwards.
  await desktop.reload()
  await line.getByText('Unlocked', { exact: true }).waitFor()
  check('the player sees that they have it', true)
  await desktop.screenshot({ path: join(OUT, 'desktop-player-light.png') })
  await give.click()
  await picker.getByLabel('Find a player').fill(player)
  await picker.getByText('Nobody to give it to.').waitFor()
  check('a player who has it is not offered again', (await picker.getByRole('listitem').count()) === 0)
  await page.keyboard.press('Escape')
  await page.getByRole('switch', { name: champion }).click()
  await give.waitFor({ state: 'detached' })
  check('one that is off cannot be given', (await stored()).enabled === false, JSON.stringify(await stored()))
} catch (error) {
  check('the E2E script ran to the end', false, error instanceof Error ? error.message : String(error))
  let index = 0
  for (const context of browser.contexts()) {
    for (const page of context.pages()) {
      await page.screenshot({ path: join(OUT, `failure-${++index}.png`), fullPage: true }).catch(() => {})
    }
  }
} finally {
  const rule = await stored().catch(() => undefined)
  if (rule?.enabled) {
    await adminApi.put(`${BASE}/api/admin/achievements/${rule.id}`, { data: { ...rule, enabled: false } })
  }
  await browser.close()
}

process.exit(finish('GIVEN ACHIEVEMENTS E2E', OUT))
